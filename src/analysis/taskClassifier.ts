/**
 * Task Classifier Module
 * 
 * Classifies coding tasks based on keyword and pattern matching
 * in the user prompt text.
 */

import { TaskType, TaskClassification } from '../types';

/**
 * Task detection patterns with priority-ordered keywords.
 * Earlier entries have higher priority when confidence is equal.
 */
const TASK_PATTERNS: Record<TaskType, string[]> = {
    bugfix: [
        'fix', 'bug', 'error', 'issue', 'crash', 'broken', 'doesn\'t work',
        'not working', 'fails', 'failing', 'exception', 'undefined', 'null',
        'wrong', 'incorrect', 'debug', 'investigate', 'troubleshoot', 'resolve'
    ],
    refactor: [
        'refactor', 'cleanup', 'clean up', 'improve', 'restructure', 'reorganize',
        'simplify', 'extract', 'move', 'rename', 'split', 'merge', 'consolidate',
        'deduplicate', 'dry', 'modularize', 'decouple'
    ],
    feature: [
        'add', 'implement', 'create', 'build', 'new', 'feature', 'develop',
        'make', 'generate', 'introduce', 'support', 'enable', 'allow',
        'integrate', 'connect', 'hook up'
    ],
    tests: [
        'test', 'spec', 'coverage', 'mock', 'stub', 'unit test', 'integration test',
        'e2e', 'end-to-end', 'testing', 'assertion', 'expect', 'jest', 'mocha',
        'vitest', 'pytest', 'rspec'
    ],
    docs: [
        'document', 'documentation', 'readme', 'comment', 'jsdoc', 'docstring',
        'explain', 'describe', 'tsdoc', 'api doc', 'wiki', 'guide', 'tutorial'
    ],
    architecture: [
        'architect', 'architecture', 'design', 'migrate', 'migration', 'redesign',
        'system', 'infrastructure', 'schema', 'database', 'api design',
        'microservice', 'monolith', 'scale', 'scaling'
    ],
    performance: [
        'performance', 'speed', 'fast', 'slow', 'optimize', 'optimization',
        'memory', 'cpu', 'latency', 'throughput', 'cache', 'caching',
        'efficient', 'bottleneck', 'profile', 'benchmark'
    ],
    security: [
        'security', 'vulnerability', 'auth', 'authentication', 'authorization',
        'encrypt', 'encryption', 'xss', 'csrf', 'sql injection', 'sanitize',
        'validate', 'secure', 'permission', 'access control', 'oauth', 'jwt'
    ],
    unknown: []
};

/**
 * Task priority order for tie-breaking.
 * Lower index = higher priority.
 */
const TASK_PRIORITY: TaskType[] = [
    'security',
    'bugfix',
    'architecture',
    'feature',
    'refactor',
    'performance',
    'tests',
    'docs',
    'unknown'
];

/**
 * Normalize text for matching (lowercase, remove extra whitespace).
 */
function normalizeText(text: string): string {
    return text.toLowerCase().replace(/\s+/g, ' ').trim();
}

/**
 * Count keyword matches in text.
 */
function countMatches(text: string, keywords: string[]): { count: number; matched: string[] } {
    const normalizedText = normalizeText(text);
    const matched: string[] = [];
    let count = 0;

    for (const keyword of keywords) {
        const normalizedKeyword = normalizeText(keyword);

        // Use word boundary matching for single words
        // For multi-word phrases, use substring matching
        let regex: RegExp;
        if (normalizedKeyword.includes(' ')) {
            regex = new RegExp(normalizedKeyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
        } else {
            regex = new RegExp(`\\b${normalizedKeyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
        }

        const matches = normalizedText.match(regex);
        if (matches) {
            count += matches.length;
            matched.push(keyword);
        }
    }

    return { count, matched };
}

/**
 * Calculate confidence score based on match count and text length.
 */
function calculateConfidence(matchCount: number, textLength: number, taskType: TaskType): number {
    if (matchCount === 0) {
        return 0;
    }

    // Base confidence from match density
    const density = matchCount / Math.max(textLength / 100, 1);

    // Scale to 0-1 range with diminishing returns
    let confidence = Math.min(0.95, 0.3 + density * 0.5);

    // Boost for high-priority task types with strong matches
    if (matchCount >= 3 && TASK_PRIORITY.indexOf(taskType) < 4) {
        confidence = Math.min(0.95, confidence + 0.1);
    }

    return Math.round(confidence * 100) / 100;
}

/**
 * Classify a task based on the prompt text.
 */
export function classifyTask(promptText: string): TaskClassification {
    const allMatches: Array<{ type: TaskType; count: number; matched: string[] }> = [];

    // Check all task types
    for (const [taskType, keywords] of Object.entries(TASK_PATTERNS)) {
        if (taskType === 'unknown' || keywords.length === 0) {
            continue;
        }

        const { count, matched } = countMatches(promptText, keywords);
        if (count > 0) {
            allMatches.push({
                type: taskType as TaskType,
                count,
                matched
            });
        }
    }

    // Sort by count (descending), then by priority
    allMatches.sort((a, b) => {
        if (b.count !== a.count) {
            return b.count - a.count;
        }
        return TASK_PRIORITY.indexOf(a.type) - TASK_PRIORITY.indexOf(b.type);
    });

    // Return best match or unknown
    if (allMatches.length === 0) {
        return {
            taskType: 'unknown',
            confidence: 0,
            keywords: [],
            allMatches: []
        };
    }

    const best = allMatches[0];
    const confidence = calculateConfidence(best.count, promptText.length, best.type);

    return {
        taskType: best.type,
        confidence,
        keywords: best.matched,
        allMatches: allMatches.map(m => ({ type: m.type, count: m.count }))
    };
}

/**
 * Get keywords for a specific task type.
 */
export function getTaskKeywords(taskType: TaskType): string[] {
    return [...(TASK_PATTERNS[taskType] || [])];
}

/**
 * Get all supported task types.
 */
export function getSupportedTaskTypes(): TaskType[] {
    return Object.keys(TASK_PATTERNS).filter(t => t !== 'unknown') as TaskType[];
}
