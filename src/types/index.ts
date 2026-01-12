/**
 * Model Router for Cursor - Type Definitions
 */

// ==================== Model Catalog Types ====================

export interface ModelPricing {
    input_per_1m: number;
    output_per_1m: number;
    cached_input_per_1m?: number;
}

export interface ModelBenchmarks {
    swebench_verified?: number;
    swebench_lite?: number;
    swebench_full?: number;
}

export type LatencyClass = 'fast' | 'medium' | 'slow';

export type TaskType =
    | 'bugfix'
    | 'refactor'
    | 'feature'
    | 'tests'
    | 'docs'
    | 'architecture'
    | 'performance'
    | 'security'
    | 'unknown';

export interface ModelDefinition {
    name: string;
    displayName: string;
    provider: string;
    context_window_tokens: number;
    benchmarks: ModelBenchmarks;
    pricing: ModelPricing;
    latency_class: LatencyClass;
    strengths: TaskType[];
    weaknesses: TaskType[];
    enabled: boolean;
}

export interface ModelCatalog {
    models: ModelDefinition[];
    lastUpdated?: string;
}

// ==================== Token Estimation Types ====================

export interface TokenEstimate {
    promptTokens: number;
    contextTokens: number;
    expectedOutputTokens: number;
    totalTokens: number;
    method: 'exact' | 'approximate';
    breakdown?: {
        [filename: string]: number;
    };
}

export interface TokenCalibrationMap {
    [extension: string]: number;
}

// ==================== Task Classification Types ====================

export interface TaskClassification {
    taskType: TaskType;
    confidence: number;
    keywords: string[];
    allMatches: Array<{ type: TaskType; count: number }>;
}

// ==================== Complexity Analysis Types ====================

export type ComplexityBucket = 'LOW' | 'MED' | 'HIGH' | 'VERY_HIGH';

export interface ComplexityMetrics {
    fileCount: number;
    totalLoc: number;
    dependencyFanout: number;
    churnLoc: number;
    languageCount: number;
    hasInfraPatterns: boolean;
    hasConcurrencyPatterns: boolean;
    hasSchemaPatterns: boolean;
}

export interface ComplexityAnalysis {
    score: number; // 0-100
    bucket: ComplexityBucket;
    metrics: ComplexityMetrics;
}

// ==================== Context Collection Types ====================

export interface FileContext {
    path: string;
    relativePath: string;
    content: string;
    language: string;
    extension: string;
    loc: number;
    bytes: number;
}

export interface GitContext {
    stagedDiff: string;
    workingDiff: string;
    stagedLoc: number;
    workingLoc: number;
}

export interface AnalysisContext {
    prompt: string;
    files: FileContext[];
    workspaceRoot: string;
    git?: GitContext;
    tokenEstimate: TokenEstimate;
    taskClassification: TaskClassification;
    complexity: ComplexityAnalysis;
}

// ==================== Gemini CLI Types ====================

export type DifficultyLevel = 'trivial' | 'easy' | 'medium' | 'hard' | 'very_hard';
export type ContextBreadth = 'selected' | 'related' | 'full_repo';
export type ModelTier = 'small' | 'medium' | 'large';

export interface GeminiDifficultyAssessment {
    difficulty: DifficultyLevel;
    reasoningDepth: number; // 1-5
    risk: number; // 0-1
    recommendedContextBreadth: ContextBreadth;
    suggestedModelTier: ModelTier;
    confidence: number;
    reasoning?: string;
}

// ==================== Scoring Types ====================

export interface ScoringWeights {
    quality: number;
    fit: number;
    speed: number;
    cost: number;
}

export interface CostEstimate {
    inputCost: number;
    outputCost: number;
    totalCost: number;
}

export interface ModelScore {
    model: ModelDefinition;
    utilityScore: number;
    qualityScore: number;
    contextFit: number;
    speedScore: number;
    costEstimate: CostEstimate;
    normalizedCost: number;
    rejected: boolean;
    rejectionReason?: string;
    rationale: string[];
}

export interface RecommendationResult {
    bestModel: ModelScore;
    alternatives: ModelScore[];
    confidence: number;
    allScores: ModelScore[];
    analysisContext: AnalysisContext;
    geminiAssessment?: GeminiDifficultyAssessment;
    timestamp: string;
}

// ==================== History/Telemetry Types ====================

export interface HistoryEntry {
    id: string;
    timestamp: string;
    taskType: TaskType;
    complexity: ComplexityBucket;
    tokenEstimate: TokenEstimate;
    recommendedModel: string;
    chosenModel: string;
    wasOverride: boolean;
    overrideReason?: string;
    outcome?: 'success' | 'failure' | 'unknown';
    costActual?: number;
}

// ==================== Configuration Types ====================

export interface RouterConfiguration {
    weights: ScoringWeights;
    maxCostPerRequest: number;
    useGeminiCli: boolean;
    geminiCliPath: string;
    geminiCliTimeout: number;
    noExternalContext: boolean;
    contextWindowMargin: number;
}

// ==================== Benchmark/Pricing Data Types ====================

export interface BenchmarkEntry {
    name: string;
    score_verified?: number;
    score_lite?: number;
    score_full?: number;
    agent?: string;
    date: string;
}

export interface BenchmarkData {
    lastUpdated: string;
    sourceUrl: string;
    models: BenchmarkEntry[];
}

export interface PricingEntry {
    name: string;
    input_per_1m: number;
    output_per_1m: number;
    cached_input_per_1m?: number;
}

export interface PricingData {
    lastUpdated: string;
    sourceUrl: string;
    models: PricingEntry[];
}
