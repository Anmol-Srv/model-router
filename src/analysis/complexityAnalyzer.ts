/**
 * Complexity Analyzer Module
 * 
 * Analyzes codebase complexity signals from selected files
 * and git context to determine task difficulty.
 */

import {
    ComplexityMetrics,
    ComplexityAnalysis,
    ComplexityBucket,
    FileContext,
    GitContext
} from '../types';

/**
 * Patterns that indicate infrastructure/config code.
 */
const INFRA_PATTERNS = [
    /docker/i,
    /kubernetes|k8s/i,
    /terraform/i,
    /ansible/i,
    /cloudformation/i,
    /helm/i,
    /nginx|apache/i,
    /\.env/,
    /config\.(json|yaml|yml|toml)/i,
    /ci\/cd|\.github\/workflows|\.gitlab-ci/i
];

/**
 * Patterns that indicate concurrent/async code complexity.
 */
const CONCURRENCY_PATTERNS = [
    /\basync\b/,
    /\bawait\b/,
    /\bPromise\b/,
    /\bthread\b/i,
    /\bmutex\b/i,
    /\block\b/i,
    /\bchannel\b/,
    /\bworker\b/i,
    /\bparallel\b/i,
    /\bconcurrent\b/i,
    /\brace\s*condition\b/i,
    /\bdeadlock\b/i
];

/**
 * Patterns that indicate schema/database code.
 */
const SCHEMA_PATTERNS = [
    /migration/i,
    /schema/i,
    /\bCREATE\s+TABLE\b/i,
    /\bALTER\s+TABLE\b/i,
    /\.prisma$/,
    /\.sql$/,
    /drizzle|typeorm|sequelize|knex/i,
    /mongoose\.Schema/i
];

/**
 * Count lines of code (non-empty, non-comment approximation).
 */
function countLoc(content: string): number {
    const lines = content.split('\n');
    let loc = 0;

    for (const line of lines) {
        const trimmed = line.trim();
        // Skip empty lines and common comment patterns
        if (
            trimmed.length === 0 ||
            trimmed.startsWith('//') ||
            trimmed.startsWith('#') ||
            trimmed.startsWith('/*') ||
            trimmed.startsWith('*') ||
            trimmed.startsWith('"""') ||
            trimmed.startsWith("'''")
        ) {
            continue;
        }
        loc++;
    }

    return loc;
}

/**
 * Count import/require statements in a file.
 */
function countImports(content: string): number {
    const importPatterns = [
        /^\s*import\s+/gm,
        /^\s*from\s+['"][^'"]+['"]\s+import/gm,
        /require\s*\(['"]/g,
        /^\s*using\s+/gm,
        /^\s*#include\s+/gm
    ];

    let count = 0;
    for (const pattern of importPatterns) {
        const matches = content.match(pattern);
        if (matches) {
            count += matches.length;
        }
    }

    return count;
}

/**
 * Check if content matches any patterns in a list.
 */
function hasPatternMatch(content: string, patterns: RegExp[]): boolean {
    return patterns.some(pattern => pattern.test(content));
}

/**
 * Detect unique languages from file extensions.
 */
function detectLanguages(files: FileContext[]): Set<string> {
    const languageMap: Record<string, string> = {
        ts: 'typescript',
        tsx: 'typescript',
        js: 'javascript',
        jsx: 'javascript',
        py: 'python',
        java: 'java',
        kt: 'kotlin',
        go: 'go',
        rs: 'rust',
        rb: 'ruby',
        php: 'php',
        cs: 'csharp',
        cpp: 'cpp',
        c: 'c',
        swift: 'swift',
        scala: 'scala'
    };

    const languages = new Set<string>();

    for (const file of files) {
        const ext = file.extension.toLowerCase().replace(/^\./, '');
        const lang = languageMap[ext];
        if (lang) {
            languages.add(lang);
        } else if (ext) {
            languages.add(ext);
        }
    }

    return languages;
}

/**
 * Calculate complexity bucket from score.
 */
function scoreToBucket(score: number): ComplexityBucket {
    if (score < 25) return 'LOW';
    if (score < 50) return 'MED';
    if (score < 75) return 'HIGH';
    return 'VERY_HIGH';
}

/**
 * Analyze complexity of the given context.
 */
export function analyzeComplexity(
    files: FileContext[],
    git?: GitContext
): ComplexityAnalysis {
    // Aggregate metrics
    let totalLoc = 0;
    let dependencyFanout = 0;
    let hasInfra = false;
    let hasConcurrency = false;
    let hasSchema = false;

    for (const file of files) {
        totalLoc += countLoc(file.content);
        dependencyFanout += countImports(file.content);

        if (!hasInfra && hasPatternMatch(file.content, INFRA_PATTERNS)) {
            hasInfra = true;
        }
        if (!hasConcurrency && hasPatternMatch(file.content, CONCURRENCY_PATTERNS)) {
            hasConcurrency = true;
        }
        if (!hasSchema && hasPatternMatch(file.content, SCHEMA_PATTERNS)) {
            hasSchema = true;
        }
    }

    // Git churn
    let churnLoc = 0;
    if (git) {
        churnLoc = git.stagedLoc + git.workingLoc;
    }

    // Language diversity
    const languages = detectLanguages(files);

    const metrics: ComplexityMetrics = {
        fileCount: files.length,
        totalLoc,
        dependencyFanout,
        churnLoc,
        languageCount: languages.size,
        hasInfraPatterns: hasInfra,
        hasConcurrencyPatterns: hasConcurrency,
        hasSchemaPatterns: hasSchema
    };

    // Calculate score (0-100)
    let score = 0;

    // File count contribution (0-20)
    score += Math.min(20, files.length * 2);

    // LOC contribution (0-25)
    score += Math.min(25, totalLoc / 100);

    // Dependencies (0-15)
    score += Math.min(15, dependencyFanout / 5);

    // Churn (0-10)
    score += Math.min(10, churnLoc / 50);

    // Language diversity (0-10)
    score += Math.min(10, (languages.size - 1) * 5);

    // Pattern bonuses (0-20)
    if (hasInfra) score += 7;
    if (hasConcurrency) score += 8;
    if (hasSchema) score += 5;

    // Clamp to 0-100
    score = Math.min(100, Math.max(0, Math.round(score)));

    return {
        score,
        bucket: scoreToBucket(score),
        metrics
    };
}

/**
 * Get a human-readable summary of complexity.
 */
export function getComplexitySummary(analysis: ComplexityAnalysis): string {
    const { metrics, bucket, score } = analysis;

    const parts: string[] = [
        `${metrics.fileCount} file(s)`,
        `${metrics.totalLoc} LOC`,
        `${metrics.dependencyFanout} imports`
    ];

    if (metrics.languageCount > 1) {
        parts.push(`${metrics.languageCount} languages`);
    }

    if (metrics.hasInfraPatterns) {
        parts.push('infra code');
    }

    if (metrics.hasConcurrencyPatterns) {
        parts.push('async/concurrent patterns');
    }

    if (metrics.hasSchemaPatterns) {
        parts.push('schema/migrations');
    }

    return `Complexity: ${bucket} (${score}/100) - ${parts.join(', ')}`;
}
