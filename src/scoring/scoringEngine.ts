/**
 * Scoring Engine Module
 * 
 * Core utility scoring algorithm that computes the best model
 * for a given task based on quality, cost, fit, and speed.
 */

import {
    ModelDefinition,
    ModelScore,
    ScoringWeights,
    AnalysisContext,
    CostEstimate,
    RecommendationResult,
    GeminiDifficultyAssessment,
    TaskType
} from '../types';
import { getEnabledModels, estimateModelCost } from './modelCatalog';

/**
 * Default scoring weights.
 */
export const DEFAULT_WEIGHTS: ScoringWeights = {
    quality: 0.4,
    fit: 0.2,
    speed: 0.1,
    cost: 0.3
};

/**
 * Speed scores by latency class.
 */
const SPEED_SCORES: Record<string, number> = {
    fast: 1.0,
    medium: 0.6,
    slow: 0.3
};

/**
 * Task type to benchmark weight mapping.
 * Some tasks benefit more from high benchmark scores.
 */
const TASK_BENCHMARK_WEIGHTS: Record<TaskType, number> = {
    bugfix: 1.0,
    refactor: 1.0,
    feature: 1.0,
    architecture: 1.2,
    security: 1.1,
    performance: 0.9,
    tests: 0.9,
    docs: 0.5,
    unknown: 0.8
};

/**
 * Check if a model should be rejected based on hard filters.
 */
function checkHardFilters(
    model: ModelDefinition,
    context: AnalysisContext,
    maxCostPerRequest: number,
    contextWindowMargin: number
): { rejected: boolean; reason?: string } {
    const { tokenEstimate } = context;
    const totalInputTokens = tokenEstimate.promptTokens + tokenEstimate.contextTokens;

    // Check context window fit
    const maxTokens = model.context_window_tokens * contextWindowMargin;
    if (totalInputTokens > maxTokens) {
        return {
            rejected: true,
            reason: `Exceeds context window (${totalInputTokens.toLocaleString()} > ${Math.floor(maxTokens).toLocaleString()} tokens)`
        };
    }

    // Check if model is disabled
    if (!model.enabled) {
        return {
            rejected: true,
            reason: 'Model is disabled'
        };
    }

    // Check cost constraint
    const cost = estimateModelCost(
        model,
        totalInputTokens,
        tokenEstimate.expectedOutputTokens
    );

    if (cost.totalCost > maxCostPerRequest) {
        return {
            rejected: true,
            reason: `Exceeds max cost ($${cost.totalCost.toFixed(4)} > $${maxCostPerRequest.toFixed(2)})`
        };
    }

    // Check if model is weak for this task type
    const taskType = context.taskClassification.taskType;
    if (model.weaknesses.includes(taskType as any)) {
        // Don't reject, but will penalize in scoring
    }

    return { rejected: false };
}

/**
 * Calculate quality score based on benchmarks and task type.
 */
function calculateQualityScore(
    model: ModelDefinition,
    context: AnalysisContext,
    geminiAssessment?: GeminiDifficultyAssessment
): number {
    const taskType = context.taskClassification.taskType;
    const benchmarkWeight = TASK_BENCHMARK_WEIGHTS[taskType];

    // Base score from SWE-bench verified
    let score = model.benchmarks.swebench_verified || 0.3;

    // Apply task-specific weighting
    score *= benchmarkWeight;

    // Bonus for task strengths
    if (model.strengths.includes(taskType as any)) {
        score = Math.min(1.0, score * 1.15);
    }

    // Penalty for task weaknesses
    if (model.weaknesses.includes(taskType as any)) {
        score *= 0.75;
    }

    // Adjust based on complexity
    const complexity = context.complexity;
    if (complexity.bucket === 'HIGH' || complexity.bucket === 'VERY_HIGH') {
        // High complexity benefits from top-tier models
        if (score >= 0.6) {
            score = Math.min(1.0, score * 1.1);
        } else {
            score *= 0.9;
        }
    }

    // Adjust based on Gemini assessment if available
    if (geminiAssessment) {
        const difficultyMultipliers: Record<string, number> = {
            trivial: 0.9,
            easy: 0.95,
            medium: 1.0,
            hard: 1.1,
            very_hard: 1.2
        };

        const multiplier = difficultyMultipliers[geminiAssessment.difficulty] || 1.0;

        // For hard tasks, boost high-quality models
        if (geminiAssessment.difficulty === 'hard' || geminiAssessment.difficulty === 'very_hard') {
            if (score >= 0.5) {
                score = Math.min(1.0, score * multiplier);
            }
        }
    }

    return Math.round(score * 1000) / 1000;
}

/**
 * Calculate context fit score.
 */
function calculateContextFitScore(
    model: ModelDefinition,
    context: AnalysisContext,
    contextWindowMargin: number
): number {
    const totalInputTokens = context.tokenEstimate.promptTokens + context.tokenEstimate.contextTokens;
    const maxTokens = model.context_window_tokens * contextWindowMargin;

    // How much of the context window is being used
    const utilization = totalInputTokens / maxTokens;

    if (utilization > 1) {
        return 0; // Doesn't fit
    }

    // Optimal utilization is around 30-60% - not too cramped, not wasting capacity
    if (utilization < 0.3) {
        // Model is oversized for this task - slight penalty
        return 0.8 + (utilization / 0.3) * 0.2;
    } else if (utilization <= 0.6) {
        return 1.0; // Optimal
    } else if (utilization <= 0.85) {
        // Getting tight but still good
        return 1.0 - ((utilization - 0.6) / 0.25) * 0.2;
    } else {
        // Very tight - higher risk of issues
        return 0.6 - ((utilization - 0.85) / 0.15) * 0.4;
    }
}

/**
 * Calculate speed score.
 */
function calculateSpeedScore(model: ModelDefinition): number {
    return SPEED_SCORES[model.latency_class] || 0.5;
}

/**
 * Calculate normalized cost score.
 * Lower cost = higher score.
 */
function calculateNormalizedCost(
    model: ModelDefinition,
    context: AnalysisContext,
    allModels: ModelDefinition[]
): { cost: CostEstimate; normalized: number } {
    const totalInputTokens = context.tokenEstimate.promptTokens + context.tokenEstimate.contextTokens;
    const outputTokens = context.tokenEstimate.expectedOutputTokens;

    const cost = estimateModelCost(model, totalInputTokens, outputTokens);

    // Find min and max costs among viable models
    const allCosts = allModels.map(m =>
        estimateModelCost(m, totalInputTokens, outputTokens).totalCost
    );

    const minCost = Math.min(...allCosts);
    const maxCost = Math.max(...allCosts);

    if (maxCost === minCost) {
        return { cost, normalized: 0.5 };
    }

    // Normalize: 0 = most expensive, 1 = cheapest
    const normalized = 1 - (cost.totalCost - minCost) / (maxCost - minCost);

    return { cost, normalized };
}

/**
 * Generate rationale bullets for a model score.
 */
function generateRationale(
    model: ModelDefinition,
    context: AnalysisContext,
    scores: { quality: number; fit: number; speed: number; cost: CostEstimate }
): string[] {
    const rationale: string[] = [];

    // Context info
    rationale.push(
        `${context.files.length} file(s), ${context.tokenEstimate.totalTokens.toLocaleString()} tokens estimated`
    );

    // Task classification
    const task = context.taskClassification;
    rationale.push(
        `Task type: ${task.taskType} (${Math.round(task.confidence * 100)}% confidence)`
    );

    // Complexity
    rationale.push(
        `Complexity: ${context.complexity.bucket} (${context.complexity.score}/100)`
    );

    // Quality note
    const benchScore = model.benchmarks.swebench_verified;
    if (benchScore) {
        rationale.push(
            `SWE-bench verified: ${(benchScore * 100).toFixed(1)}%`
        );
    }

    // Strengths/weaknesses
    if (model.strengths.includes(task.taskType as any)) {
        rationale.push(`Model strength for ${task.taskType} tasks`);
    }
    if (model.weaknesses.includes(task.taskType as any)) {
        rationale.push(`⚠️ Model weakness for ${task.taskType} tasks`);
    }

    // Cost
    rationale.push(
        `Estimated cost: $${scores.cost.totalCost.toFixed(4)}`
    );

    return rationale;
}

/**
 * Score all models for the given context.
 */
export function scoreModels(
    context: AnalysisContext,
    weights: ScoringWeights = DEFAULT_WEIGHTS,
    maxCostPerRequest: number = 2.00,
    contextWindowMargin: number = 0.85,
    geminiAssessment?: GeminiDifficultyAssessment
): ModelScore[] {
    const allModels = getEnabledModels();
    const scores: ModelScore[] = [];

    for (const model of allModels) {
        // Check hard filters
        const filterResult = checkHardFilters(model, context, maxCostPerRequest, contextWindowMargin);

        if (filterResult.rejected) {
            scores.push({
                model,
                utilityScore: -1,
                qualityScore: 0,
                contextFit: 0,
                speedScore: 0,
                costEstimate: { inputCost: 0, outputCost: 0, totalCost: 0 },
                normalizedCost: 1,
                rejected: true,
                rejectionReason: filterResult.reason,
                rationale: [filterResult.reason || 'Rejected']
            });
            continue;
        }

        // Calculate component scores
        const qualityScore = calculateQualityScore(model, context, geminiAssessment);
        const contextFit = calculateContextFitScore(model, context, contextWindowMargin);
        const speedScore = calculateSpeedScore(model);
        const { cost: costEstimate, normalized: normalizedCost } = calculateNormalizedCost(
            model,
            context,
            allModels.filter(m => !checkHardFilters(m, context, maxCostPerRequest, contextWindowMargin).rejected)
        );

        // Calculate utility score
        const utility =
            (weights.quality * qualityScore) +
            (weights.fit * contextFit) +
            (weights.speed * speedScore) -
            (weights.cost * (1 - normalizedCost));

        const rationale = generateRationale(model, context, {
            quality: qualityScore,
            fit: contextFit,
            speed: speedScore,
            cost: costEstimate
        });

        scores.push({
            model,
            utilityScore: Math.round(utility * 1000) / 1000,
            qualityScore,
            contextFit,
            speedScore,
            costEstimate,
            normalizedCost,
            rejected: false,
            rationale
        });
    }

    // Sort by utility score (descending)
    scores.sort((a, b) => b.utilityScore - a.utilityScore);

    return scores;
}

/**
 * Get recommendation result with best model and alternatives.
 */
export function getRecommendation(
    context: AnalysisContext,
    weights: ScoringWeights = DEFAULT_WEIGHTS,
    maxCostPerRequest: number = 2.00,
    contextWindowMargin: number = 0.85,
    geminiAssessment?: GeminiDifficultyAssessment
): RecommendationResult {
    const allScores = scoreModels(
        context,
        weights,
        maxCostPerRequest,
        contextWindowMargin,
        geminiAssessment
    );

    // Get viable models (not rejected)
    const viableScores = allScores.filter(s => !s.rejected);

    if (viableScores.length === 0) {
        // No viable models - include rejection reasons in error
        const rejectionSummary = allScores
            .filter(s => s.rejected)
            .slice(0, 3)
            .map(s => `${s.model.displayName}: ${s.rejectionReason}`)
            .join('; ');
        throw new Error(`No viable models found. Rejections: ${rejectionSummary}`);
    }

    const bestModel = viableScores[0];
    const alternatives = viableScores.slice(1, 4); // Top 3 alternatives

    // Calculate confidence based on margin between top choices
    let confidence = 0.5;
    if (viableScores.length >= 2) {
        const margin = bestModel.utilityScore - viableScores[1].utilityScore;
        // Larger margin = higher confidence
        confidence = Math.min(0.95, 0.5 + margin * 2);
    } else {
        confidence = 0.7; // Decently confident if only one option
    }

    return {
        bestModel,
        alternatives,
        confidence: Math.round(confidence * 100) / 100,
        allScores,
        analysisContext: context,
        geminiAssessment,
        timestamp: new Date().toISOString()
    };
}

/**
 * Format recommendation as a string for display.
 */
export function formatRecommendation(result: RecommendationResult): string {
    const best = result.bestModel;
    const lines: string[] = [];

    lines.push(`🎯 Recommended: ${best.model.displayName}`);
    lines.push(`   Provider: ${best.model.provider}`);
    lines.push(`   Utility Score: ${best.utilityScore.toFixed(3)}`);
    lines.push(`   Estimated Cost: $${best.costEstimate.totalCost.toFixed(4)}`);
    lines.push(`   Confidence: ${Math.round(result.confidence * 100)}%`);
    lines.push('');
    lines.push('📊 Rationale:');

    for (const point of best.rationale) {
        lines.push(`   • ${point}`);
    }

    if (result.alternatives.length > 0) {
        lines.push('');
        lines.push('🔄 Alternatives:');
        for (const alt of result.alternatives) {
            lines.push(
                `   • ${alt.model.displayName} (score: ${alt.utilityScore.toFixed(3)}, cost: $${alt.costEstimate.totalCost.toFixed(4)})`
            );
        }
    }

    return lines.join('\n');
}
