/**
 * Context Collector Module
 *
 * Collects context from VS Code workspace including
 * files, prompts, and git diffs.
 */
import * as vscode from 'vscode';
import { AnalysisContext } from '../types';
/**
 * Check if content contains potential secrets.
 */
export declare function containsSecrets(content: string): boolean;
/**
 * Collect context from the active editor and selection.
 */
export declare function collectContext(prompt: string): Promise<AnalysisContext>;
/**
 * Collect context from specific files.
 */
export declare function collectContextFromFiles(prompt: string, fileUris: vscode.Uri[]): Promise<AnalysisContext>;
/**
 * Get a summary string for the collected context.
 */
export declare function getContextSummary(context: AnalysisContext): string;
//# sourceMappingURL=contextCollector.d.ts.map