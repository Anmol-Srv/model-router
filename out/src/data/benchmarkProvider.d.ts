/**
 * Benchmark Provider Module
 *
 * Loads and provides access to SWE-bench benchmark data.
 */
import { BenchmarkData, BenchmarkEntry } from '../types';
/**
 * Load benchmark data from disk.
 */
export declare function loadBenchmarkData(): BenchmarkData;
/**
 * Get benchmark entry for a specific model.
 */
export declare function getBenchmarkForModel(modelName: string): BenchmarkEntry | undefined;
/**
 * Get the SWE-bench verified score for a model.
 */
export declare function getVerifiedScore(modelName: string): number | undefined;
/**
 * Get all benchmark entries.
 */
export declare function getAllBenchmarks(): BenchmarkEntry[];
/**
 * Get benchmark data last updated date.
 */
export declare function getBenchmarkDate(): string;
/**
 * Get benchmark data source URL.
 */
export declare function getBenchmarkSource(): string;
/**
 * Clear cached data (useful for testing or updates).
 */
export declare function clearBenchmarkCache(): void;
/**
 * Get top N models by verified score.
 */
export declare function getTopModels(n?: number): BenchmarkEntry[];
//# sourceMappingURL=benchmarkProvider.d.ts.map