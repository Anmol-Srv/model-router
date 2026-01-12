/**
 * Gemini CLI Integration Module
 * 
 * Wrapper for calling Gemini CLI to get difficulty assessments.
 * Falls back to heuristics if CLI is unavailable or times out.
 */

import { spawn } from 'child_process';
import { GeminiDifficultyAssessment, DifficultyLevel, ContextBreadth, ModelTier } from '../types';

/**
 * Default timeout for Gemini CLI calls (30 seconds).
 */
const DEFAULT_TIMEOUT = 30000;

/**
 * Maximum output size from CLI (prevent runaway output).
 */
const MAX_OUTPUT_SIZE = 50000;

/**
 * The structured prompt template for difficulty assessment.
 */
const DIFFICULTY_PROMPT = `You are a software engineering task difficulty analyzer. Analyze the following coding task and provide a structured difficulty assessment.

TASK PROMPT:
{PROMPT}

CONTEXT SUMMARY:
{CONTEXT}

Respond with ONLY a valid JSON object (no markdown, no explanation):
{
  "difficulty": "trivial|easy|medium|hard|very_hard",
  "reasoningDepth": 1-5,
  "risk": 0.0-1.0,
  "recommendedContextBreadth": "selected|related|full_repo",
  "suggestedModelTier": "small|medium|large",
  "confidence": 0.0-1.0,
  "reasoning": "Brief explanation"
}

Where:
- difficulty: overall task difficulty level
- reasoningDepth: how much multi-step reasoning is needed (1=simple, 5=complex)
- risk: likelihood of partial changes or hidden coupling issues
- recommendedContextBreadth: how much of the codebase is needed
- suggestedModelTier: recommended model capability level
- confidence: your confidence in this assessment`;

/**
 * Check if Gemini CLI is available.
 */
export async function isGeminiCliAvailable(cliPath: string = 'gemini'): Promise<boolean> {
    return new Promise((resolve) => {
        const process = spawn(cliPath, ['--version'], {
            stdio: 'pipe',
            timeout: 5000
        });

        process.on('error', () => resolve(false));
        process.on('close', (code) => resolve(code === 0));

        // Timeout
        setTimeout(() => {
            process.kill();
            resolve(false);
        }, 5000);
    });
}

/**
 * Parse and validate the CLI output as a difficulty assessment.
 */
function parseAssessment(output: string): GeminiDifficultyAssessment | null {
    try {
        // Try to extract JSON from the output
        const jsonMatch = output.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            console.warn('No JSON found in Gemini CLI output');
            return null;
        }

        const parsed = JSON.parse(jsonMatch[0]);

        // Validate required fields
        const validDifficulties: DifficultyLevel[] = ['trivial', 'easy', 'medium', 'hard', 'very_hard'];
        const validBreadths: ContextBreadth[] = ['selected', 'related', 'full_repo'];
        const validTiers: ModelTier[] = ['small', 'medium', 'large'];

        if (!validDifficulties.includes(parsed.difficulty)) {
            console.warn('Invalid difficulty level:', parsed.difficulty);
            return null;
        }

        if (typeof parsed.reasoningDepth !== 'number' || parsed.reasoningDepth < 1 || parsed.reasoningDepth > 5) {
            parsed.reasoningDepth = 3; // Default
        }

        if (typeof parsed.risk !== 'number' || parsed.risk < 0 || parsed.risk > 1) {
            parsed.risk = 0.5; // Default
        }

        if (!validBreadths.includes(parsed.recommendedContextBreadth)) {
            parsed.recommendedContextBreadth = 'selected';
        }

        if (!validTiers.includes(parsed.suggestedModelTier)) {
            parsed.suggestedModelTier = 'medium';
        }

        if (typeof parsed.confidence !== 'number' || parsed.confidence < 0 || parsed.confidence > 1) {
            parsed.confidence = 0.7;
        }

        return {
            difficulty: parsed.difficulty,
            reasoningDepth: Math.round(parsed.reasoningDepth),
            risk: parsed.risk,
            recommendedContextBreadth: parsed.recommendedContextBreadth,
            suggestedModelTier: parsed.suggestedModelTier,
            confidence: parsed.confidence,
            reasoning: parsed.reasoning || undefined
        };
    } catch (error) {
        console.error('Failed to parse Gemini CLI output:', error);
        return null;
    }
}

/**
 * Call Gemini CLI for difficulty assessment.
 */
export async function assessWithGemini(
    prompt: string,
    contextSummary: string,
    cliPath: string = 'gemini',
    timeoutMs: number = DEFAULT_TIMEOUT
): Promise<GeminiDifficultyAssessment | null> {
    // Build the full prompt
    const fullPrompt = DIFFICULTY_PROMPT
        .replace('{PROMPT}', prompt)
        .replace('{CONTEXT}', contextSummary);

    return new Promise((resolve) => {
        let output = '';
        let errorOutput = '';
        let killed = false;

        // Spawn Gemini CLI with prompt
        const process = spawn(cliPath, ['-p', fullPrompt, '--json'], {
            stdio: 'pipe',
            env: { ...globalThis.process.env }
        });

        // Collect stdout
        process.stdout?.on('data', (data: Buffer) => {
            if (output.length < MAX_OUTPUT_SIZE) {
                output += data.toString();
            }
        });

        // Collect stderr
        process.stderr?.on('data', (data: Buffer) => {
            errorOutput += data.toString();
        });

        // Handle completion
        process.on('close', (code) => {
            if (killed) {
                return;
            }

            if (code !== 0) {
                console.warn(`Gemini CLI exited with code ${code}: ${errorOutput}`);
                resolve(null);
                return;
            }

            const assessment = parseAssessment(output);
            resolve(assessment);
        });

        // Handle errors
        process.on('error', (error) => {
            console.error('Gemini CLI error:', error);
            resolve(null);
        });

        // Timeout handler
        const timer = setTimeout(() => {
            killed = true;
            process.kill('SIGTERM');
            console.warn('Gemini CLI timed out after', timeoutMs, 'ms');
            resolve(null);
        }, timeoutMs);

        // Clear timeout on completion
        process.on('close', () => {
            clearTimeout(timer);
        });
    });
}

/**
 * Get a heuristic-based difficulty assessment when CLI is unavailable.
 * This is a fallback based on simple analysis of the prompt and context.
 */
export function getHeuristicAssessment(
    promptLength: number,
    fileCount: number,
    totalLoc: number,
    complexityScore: number
): GeminiDifficultyAssessment {
    // Simple heuristics based on metrics
    let difficulty: DifficultyLevel = 'medium';
    let reasoningDepth = 3;
    let risk = 0.3;
    let contextBreadth: ContextBreadth = 'selected';
    let modelTier: ModelTier = 'medium';

    // Adjust based on file count
    if (fileCount > 10) {
        difficulty = 'hard';
        contextBreadth = 'full_repo';
        risk = 0.6;
    } else if (fileCount > 5) {
        difficulty = 'medium';
        contextBreadth = 'related';
        risk = 0.4;
    } else if (fileCount <= 1) {
        difficulty = 'easy';
        risk = 0.2;
    }

    // Adjust based on complexity score
    if (complexityScore >= 75) {
        difficulty = 'very_hard';
        reasoningDepth = 5;
        modelTier = 'large';
        risk = 0.7;
    } else if (complexityScore >= 50) {
        difficulty = 'hard';
        reasoningDepth = 4;
        modelTier = 'large';
    } else if (complexityScore >= 25) {
        reasoningDepth = 3;
    } else {
        difficulty = 'easy';
        reasoningDepth = 2;
        modelTier = 'small';
    }

    // Adjust based on LOC
    if (totalLoc > 2000) {
        modelTier = 'large';
        risk = Math.min(0.8, risk + 0.2);
    } else if (totalLoc > 500) {
        modelTier = modelTier === 'small' ? 'medium' : modelTier;
    }

    return {
        difficulty,
        reasoningDepth,
        risk,
        recommendedContextBreadth: contextBreadth,
        suggestedModelTier: modelTier,
        confidence: 0.5, // Lower confidence for heuristics
        reasoning: 'Heuristic-based assessment (Gemini CLI unavailable)'
    };
}

/**
 * Get difficulty assessment, preferring CLI but falling back to heuristics.
 */
export async function getDifficultyAssessment(
    prompt: string,
    contextSummary: string,
    metrics: { fileCount: number; totalLoc: number; complexityScore: number },
    useGeminiCli: boolean = true,
    cliPath: string = 'gemini',
    timeoutMs: number = DEFAULT_TIMEOUT
): Promise<{ assessment: GeminiDifficultyAssessment; source: 'gemini' | 'heuristic' }> {
    if (useGeminiCli) {
        const available = await isGeminiCliAvailable(cliPath);

        if (available) {
            const assessment = await assessWithGemini(prompt, contextSummary, cliPath, timeoutMs);

            if (assessment) {
                return { assessment, source: 'gemini' };
            }
        }
    }

    // Fall back to heuristics
    const assessment = getHeuristicAssessment(
        prompt.length,
        metrics.fileCount,
        metrics.totalLoc,
        metrics.complexityScore
    );

    return { assessment, source: 'heuristic' };
}
