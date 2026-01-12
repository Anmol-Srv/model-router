/**
 * Token Estimation Module
 *
 * Provides token counting with two tiers:
 * - Tier A (Exact): Uses tokenizer libraries when available
 * - Tier B (Approximate): Uses calibrated char/factor ratios
 */
import { TokenEstimate, TokenCalibrationMap, TaskType } from '../types';
/**
 * Estimate tokens for the prompt and context files.
 */
export declare function estimateTokens(promptText: string, contextFiles: Array<{
    content: string;
    extension: string;
    path?: string;
}>, taskType?: TaskType): TokenEstimate;
/**
 * Estimate tokens for a single text string.
 */
export declare function estimateStringTokens(text: string): number;
/**
 * Get all calibration factors for reference.
 */
export declare function getCalibrationMap(): TokenCalibrationMap;
/**
 * Validate if tokens will fit in a context window.
 */
export declare function willFitInContext(estimate: TokenEstimate, contextWindowSize: number, margin?: number): {
    fits: boolean;
    utilization: number;
    availableForOutput: number;
};
//# sourceMappingURL=tokenEstimator.d.ts.map