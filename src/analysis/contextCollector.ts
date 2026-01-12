/**
 * Context Collector Module
 * 
 * Collects context from VS Code workspace including
 * files, prompts, and git diffs.
 */

import * as vscode from 'vscode';
import * as path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';
import { FileContext, GitContext, AnalysisContext } from '../types';
import { estimateTokens } from './tokenEstimator';
import { classifyTask } from './taskClassifier';
import { analyzeComplexity } from './complexityAnalyzer';

const execAsync = promisify(exec);

/**
 * Secret patterns to detect and potentially redact.
 */
const SECRET_PATTERNS = [
    /api[_-]?key/i,
    /secret[_-]?key/i,
    /password/i,
    /token/i,
    /private[_-]?key/i,
    /aws[_-]?access/i,
    /credentials/i
];

/**
 * Files to exclude from context by default.
 */
const EXCLUDED_FILES = [
    '.env',
    '.env.local',
    '.env.production',
    '.env.development',
    'id_rsa',
    'id_ed25519',
    '*.pem',
    '*.key',
    'credentials.json',
    'secrets.yaml',
    'secrets.json'
];

/**
 * Check if a file should be excluded.
 */
function shouldExcludeFile(filename: string): boolean {
    const basename = path.basename(filename);

    for (const pattern of EXCLUDED_FILES) {
        if (pattern.includes('*')) {
            const regex = new RegExp('^' + pattern.replace('*', '.*') + '$', 'i');
            if (regex.test(basename)) {
                return true;
            }
        } else if (basename.toLowerCase() === pattern.toLowerCase()) {
            return true;
        }
    }

    return false;
}

/**
 * Check if content contains potential secrets.
 */
export function containsSecrets(content: string): boolean {
    return SECRET_PATTERNS.some(pattern => pattern.test(content));
}

/**
 * Get language ID from file extension.
 */
function getLanguage(extension: string): string {
    const languageMap: Record<string, string> = {
        ts: 'typescript',
        tsx: 'typescriptreact',
        js: 'javascript',
        jsx: 'javascriptreact',
        py: 'python',
        java: 'java',
        go: 'go',
        rs: 'rust',
        rb: 'ruby',
        php: 'php',
        cs: 'csharp',
        cpp: 'cpp',
        c: 'c',
        swift: 'swift',
        kt: 'kotlin',
        scala: 'scala',
        md: 'markdown',
        json: 'json',
        yaml: 'yaml',
        yml: 'yaml',
        xml: 'xml',
        html: 'html',
        css: 'css',
        scss: 'scss',
        sql: 'sql'
    };

    const ext = extension.toLowerCase().replace(/^\./, '');
    return languageMap[ext] || 'plaintext';
}

/**
 * Read a file and create FileContext.
 */
async function readFileContext(uri: vscode.Uri, workspaceRoot: string): Promise<FileContext | null> {
    try {
        if (shouldExcludeFile(uri.fsPath)) {
            return null;
        }

        const content = await vscode.workspace.fs.readFile(uri);
        const text = Buffer.from(content).toString('utf8');
        const extension = path.extname(uri.fsPath);
        const lines = text.split('\n');

        return {
            path: uri.fsPath,
            relativePath: path.relative(workspaceRoot, uri.fsPath),
            content: text,
            language: getLanguage(extension),
            extension: extension,
            loc: lines.filter(l => l.trim().length > 0).length,
            bytes: content.length
        };
    } catch (error) {
        console.error(`Error reading file ${uri.fsPath}:`, error);
        return null;
    }
}

/**
 * Get git diff information.
 */
async function getGitContext(workspaceRoot: string): Promise<GitContext | undefined> {
    try {
        // Get staged diff
        const { stdout: stagedDiff } = await execAsync('git diff --staged', {
            cwd: workspaceRoot,
            timeout: 5000
        });

        // Get working tree diff
        const { stdout: workingDiff } = await execAsync('git diff', {
            cwd: workspaceRoot,
            timeout: 5000
        });

        // Count changed lines
        const countChangedLines = (diff: string): number => {
            const lines = diff.split('\n');
            let count = 0;
            for (const line of lines) {
                if (line.startsWith('+') && !line.startsWith('+++')) {
                    count++;
                }
                if (line.startsWith('-') && !line.startsWith('---')) {
                    count++;
                }
            }
            return count;
        };

        return {
            stagedDiff,
            workingDiff,
            stagedLoc: countChangedLines(stagedDiff),
            workingLoc: countChangedLines(workingDiff)
        };
    } catch (error) {
        // Git might not be available or not a git repo
        return undefined;
    }
}

/**
 * Collect context from the active editor and selection.
 */
export async function collectContext(prompt: string): Promise<AnalysisContext> {
    const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
    const workspaceRoot = workspaceFolder?.uri.fsPath || '';

    const files: FileContext[] = [];

    // Get active editor file
    const activeEditor = vscode.window.activeTextEditor;
    if (activeEditor) {
        const fileContext = await readFileContext(activeEditor.document.uri, workspaceRoot);
        if (fileContext) {
            files.push(fileContext);
        }
    }

    // Get selected files from explorer (if any)
    // Note: This is a simplified version; full implementation would
    // use vscode.window.createTreeView or similar

    // Get git context
    const git = workspaceRoot ? await getGitContext(workspaceRoot) : undefined;

    // Classify task
    const taskClassification = classifyTask(prompt);

    // Estimate tokens
    const tokenEstimate = estimateTokens(
        prompt,
        files.map(f => ({ content: f.content, extension: f.extension, path: f.path })),
        taskClassification.taskType
    );

    // Analyze complexity
    const complexity = analyzeComplexity(files, git);

    return {
        prompt,
        files,
        workspaceRoot,
        git,
        tokenEstimate,
        taskClassification,
        complexity
    };
}

/**
 * Collect context from specific files.
 */
export async function collectContextFromFiles(
    prompt: string,
    fileUris: vscode.Uri[]
): Promise<AnalysisContext> {
    const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
    const workspaceRoot = workspaceFolder?.uri.fsPath || '';

    const files: FileContext[] = [];

    for (const uri of fileUris) {
        const fileContext = await readFileContext(uri, workspaceRoot);
        if (fileContext) {
            files.push(fileContext);
        }
    }

    const git = workspaceRoot ? await getGitContext(workspaceRoot) : undefined;
    const taskClassification = classifyTask(prompt);

    const tokenEstimate = estimateTokens(
        prompt,
        files.map(f => ({ content: f.content, extension: f.extension, path: f.path })),
        taskClassification.taskType
    );

    const complexity = analyzeComplexity(files, git);

    return {
        prompt,
        files,
        workspaceRoot,
        git,
        tokenEstimate,
        taskClassification,
        complexity
    };
}

/**
 * Get a summary string for the collected context.
 */
export function getContextSummary(context: AnalysisContext): string {
    const parts: string[] = [];

    parts.push(`${context.files.length} file(s)`);
    parts.push(`${context.tokenEstimate.totalTokens.toLocaleString()} tokens estimated`);
    parts.push(`Task: ${context.taskClassification.taskType} (${Math.round(context.taskClassification.confidence * 100)}% confidence)`);
    parts.push(`Complexity: ${context.complexity.bucket}`);

    if (context.git) {
        const churn = context.git.stagedLoc + context.git.workingLoc;
        if (churn > 0) {
            parts.push(`${churn} lines changed in git`);
        }
    }

    return parts.join(', ');
}
