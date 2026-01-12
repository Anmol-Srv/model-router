/**
 * Complexity Analyzer Module
 *
 * Analyzes codebase complexity signals from selected files
 * and git context to determine task difficulty.
 */
import { ComplexityAnalysis, FileContext, GitContext } from '../types';
/**
 * Analyze complexity of the given context.
 */
export declare function analyzeComplexity(files: FileContext[], git?: GitContext): ComplexityAnalysis;
/**
 * Get a human-readable summary of complexity.
 */
export declare function getComplexitySummary(analysis: ComplexityAnalysis): string;
//# sourceMappingURL=complexityAnalyzer.d.ts.map