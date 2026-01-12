/**
 * Scoring Engine Module
 *
 * Core utility scoring algorithm that computes the best model
 * for a given task based on quality, cost, fit, and speed.
 */
import { ModelScore, ScoringWeights, AnalysisContext, RecommendationResult, GeminiDifficultyAssessment } from '../types';
/**
 * Default scoring weights.
 */
export declare const DEFAULT_WEIGHTS: ScoringWeights;
/**
 * Score all models for the given context.
 */
export declare function scoreModels(context: AnalysisContext, weights?: ScoringWeights, maxCostPerRequest?: number, contextWindowMargin?: number, geminiAssessment?: GeminiDifficultyAssessment): ModelScore[];
/**
 * Get recommendation result with best model and alternatives.
 */
export declare function getRecommendation(context: AnalysisContext, weights?: ScoringWeights, maxCostPerRequest?: number, contextWindowMargin?: number, geminiAssessment?: GeminiDifficultyAssessment): RecommendationResult;
/**
 * Format recommendation as a string for display.
 */
export declare function formatRecommendation(result: RecommendationResult): string;
//# sourceMappingURL=scoringEngine.d.ts.map