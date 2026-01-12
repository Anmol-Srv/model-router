/**
 * Benchmark Provider Module
 * 
 * Loads and provides access to SWE-bench benchmark data.
 */

import * as fs from 'fs';
import * as path from 'path';
import { BenchmarkData, BenchmarkEntry } from '../types';

let cachedData: BenchmarkData | null = null;

/**
 * Get the path to the benchmarks directory.
 */
function getBenchmarksPath(): string {
    return path.join(__dirname, '..', '..', 'data', 'benchmarks', 'swebench.json');
}

/**
 * Load benchmark data from disk.
 */
export function loadBenchmarkData(): BenchmarkData {
    if (cachedData) {
        return cachedData;
    }

    try {
        const dataPath = getBenchmarksPath();
        const content = fs.readFileSync(dataPath, 'utf8');
        cachedData = JSON.parse(content) as BenchmarkData;
        return cachedData;
    } catch (error) {
        console.error('Failed to load benchmark data:', error);
        // Return empty data structure
        return {
            lastUpdated: 'unknown',
            sourceUrl: 'https://www.swebench.com',
            models: []
        };
    }
}

/**
 * Get benchmark entry for a specific model.
 */
export function getBenchmarkForModel(modelName: string): BenchmarkEntry | undefined {
    const data = loadBenchmarkData();
    return data.models.find(m => m.name.toLowerCase() === modelName.toLowerCase());
}

/**
 * Get the SWE-bench verified score for a model.
 */
export function getVerifiedScore(modelName: string): number | undefined {
    const entry = getBenchmarkForModel(modelName);
    return entry?.score_verified;
}

/**
 * Get all benchmark entries.
 */
export function getAllBenchmarks(): BenchmarkEntry[] {
    return loadBenchmarkData().models;
}

/**
 * Get benchmark data last updated date.
 */
export function getBenchmarkDate(): string {
    return loadBenchmarkData().lastUpdated;
}

/**
 * Get benchmark data source URL.
 */
export function getBenchmarkSource(): string {
    return loadBenchmarkData().sourceUrl;
}

/**
 * Clear cached data (useful for testing or updates).
 */
export function clearBenchmarkCache(): void {
    cachedData = null;
}

/**
 * Get top N models by verified score.
 */
export function getTopModels(n: number = 5): BenchmarkEntry[] {
    const models = getAllBenchmarks();
    return models
        .filter(m => m.score_verified !== undefined)
        .sort((a, b) => (b.score_verified || 0) - (a.score_verified || 0))
        .slice(0, n);
}
