/**
 * Gemini CLI Integration Module
 *
 * Wrapper for calling Gemini CLI to get difficulty assessments.
 * Falls back to heuristics if CLI is unavailable or times out.
 */
import { GeminiDifficultyAssessment } from '../types';
/**
 * Check if Gemini CLI is available.
 */
export declare function isGeminiCliAvailable(cliPath?: string): Promise<boolean>;
/**
 * Call Gemini CLI for difficulty assessment.
 */
export declare function assessWithGemini(prompt: string, contextSummary: string, cliPath?: string, timeoutMs?: number): Promise<GeminiDifficultyAssessment | null>;
/**
 * Get a heuristic-based difficulty assessment when CLI is unavailable.
 * This is a fallback based on simple analysis of the prompt and context.
 */
export declare function getHeuristicAssessment(promptLength: number, fileCount: number, totalLoc: number, complexityScore: number): GeminiDifficultyAssessment;
/**
 * Get difficulty assessment, preferring CLI but falling back to heuristics.
 */
export declare function getDifficultyAssessment(prompt: string, contextSummary: string, metrics: {
    fileCount: number;
    totalLoc: number;
    complexityScore: number;
}, useGeminiCli?: boolean, cliPath?: string, timeoutMs?: number): Promise<{
    assessment: GeminiDifficultyAssessment;
    source: 'gemini' | 'heuristic';
}>;
//# sourceMappingURL=geminiCli.d.ts.map