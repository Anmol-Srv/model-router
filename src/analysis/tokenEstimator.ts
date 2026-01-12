/**
 * Token Estimation Module
 * 
 * Provides token counting with two tiers:
 * - Tier A (Exact): Uses tokenizer libraries when available
 * - Tier B (Approximate): Uses calibrated char/factor ratios
 */

import { TokenEstimate, TokenCalibrationMap, TaskType } from '../types';

/**
 * Calibration factors for different file types.
 * tokens ≈ chars / factor
 * Calibrated against tiktoken for common code patterns.
 */
const DEFAULT_CALIBRATION: TokenCalibrationMap = {
    // JavaScript/TypeScript family
    ts: 3.8,
    tsx: 3.6,
    js: 3.8,
    jsx: 3.6,
    mjs: 3.8,
    cjs: 3.8,

    // Python
    py: 4.0,
    pyw: 4.0,
    pyi: 4.0,

    // Other languages
    java: 3.6,
    kt: 3.7,
    scala: 3.6,
    go: 3.9,
    rs: 3.5,
    c: 4.0,
    cpp: 3.7,
    h: 4.0,
    hpp: 3.7,
    cs: 3.6,
    rb: 4.1,
    php: 3.7,
    swift: 3.8,

    // Data formats
    json: 3.2,
    yaml: 4.0,
    yml: 4.0,
    xml: 3.0,
    toml: 4.0,

    // Documentation
    md: 4.2,
    mdx: 4.0,
    txt: 4.5,
    rst: 4.2,

    // Config/Scripts
    sh: 4.2,
    bash: 4.2,
    zsh: 4.2,
    ps1: 3.8,

    // CSS/HTML
    css: 3.5,
    scss: 3.4,
    less: 3.4,
    html: 3.2,

    // Default for unknown
    default: 4.0
};

/**
 * Expected output token multipliers by task type.
 * Based on typical response patterns for different task types.
 */
const OUTPUT_MULTIPLIERS: Record<TaskType, number> = {
    bugfix: 0.5,        // Usually focused fixes
    refactor: 1.2,      // Need to rewrite code
    feature: 1.5,       // Generate new code
    tests: 1.8,         // Tests can be verbose
    docs: 0.8,          // Documentation responses
    architecture: 0.6,  // More discussion than code
    performance: 0.7,   // Targeted optimizations
    security: 0.6,      // Analysis with fixes
    unknown: 1.0        // Default baseline
};

/**
 * Get calibration factor for a file extension.
 */
function getCalibrationFactor(extension: string): number {
    const ext = extension.toLowerCase().replace(/^\./, '');
    return DEFAULT_CALIBRATION[ext] ?? DEFAULT_CALIBRATION.default;
}

/**
 * Estimate tokens for a piece of text using Tier B approximation.
 */
function estimateTextTokens(text: string, extension: string = 'txt'): number {
    if (!text || text.length === 0) {
        return 0;
    }

    const factor = getCalibrationFactor(extension);
    return Math.ceil(text.length / factor);
}

/**
 * Estimate tokens for the prompt and context files.
 */
export function estimateTokens(
    promptText: string,
    contextFiles: Array<{ content: string; extension: string; path?: string }>,
    taskType: TaskType = 'unknown'
): TokenEstimate {
    // Estimate prompt tokens
    const promptTokens = estimateTextTokens(promptText, 'txt');

    // Estimate context tokens with breakdown
    const breakdown: Record<string, number> = {};
    let contextTokens = 0;

    for (const file of contextFiles) {
        const tokens = estimateTextTokens(file.content, file.extension);
        contextTokens += tokens;

        if (file.path) {
            breakdown[file.path] = tokens;
        }
    }

    // Estimate expected output tokens based on input and task type
    const inputTokens = promptTokens + contextTokens;
    const outputMultiplier = OUTPUT_MULTIPLIERS[taskType];

    // Base output estimate: proportional to input with task-specific multiplier
    // Capped at reasonable limits
    const rawOutputEstimate = Math.ceil(inputTokens * outputMultiplier);
    const expectedOutputTokens = Math.min(
        Math.max(rawOutputEstimate, 100), // Minimum 100 tokens
        50000 // Maximum 50k tokens
    );

    const totalTokens = promptTokens + contextTokens + expectedOutputTokens;

    return {
        promptTokens,
        contextTokens,
        expectedOutputTokens,
        totalTokens,
        method: 'approximate',
        breakdown: Object.keys(breakdown).length > 0 ? breakdown : undefined
    };
}

/**
 * Estimate tokens for a single text string.
 */
export function estimateStringTokens(text: string): number {
    return estimateTextTokens(text, 'txt');
}

/**
 * Get all calibration factors for reference.
 */
export function getCalibrationMap(): TokenCalibrationMap {
    return { ...DEFAULT_CALIBRATION };
}

/**
 * Validate if tokens will fit in a context window.
 */
export function willFitInContext(
    estimate: TokenEstimate,
    contextWindowSize: number,
    margin: number = 0.85
): { fits: boolean; utilization: number; availableForOutput: number } {
    const inputTokens = estimate.promptTokens + estimate.contextTokens;
    const maxInputTokens = Math.floor(contextWindowSize * margin);
    const fits = inputTokens <= maxInputTokens;
    const utilization = inputTokens / contextWindowSize;
    const availableForOutput = Math.max(0, maxInputTokens - inputTokens);

    return { fits, utilization, availableForOutput };
}
