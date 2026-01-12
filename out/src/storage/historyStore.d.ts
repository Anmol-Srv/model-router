/**
 * History Store
 *
 * Stores recommendation history and outcomes locally.
 */
import * as vscode from 'vscode';
import { HistoryEntry, TokenEstimate, ComplexityBucket, TaskType } from '../types';
export declare class HistoryStore {
    private storageUri;
    private historyFilePath;
    private entries;
    private loaded;
    constructor(storageUri: vscode.Uri);
    /**
     * Ensure storage directory exists.
     */
    private ensureStorageDir;
    /**
     * Load history from disk.
     */
    load(): Promise<void>;
    /**
     * Save history to disk.
     */
    save(): Promise<void>;
    /**
     * Add a new history entry.
     */
    addEntry(entry: Omit<HistoryEntry, 'id'>): Promise<string>;
    /**
     * Record a recommendation.
     */
    recordRecommendation(taskType: TaskType, complexity: ComplexityBucket, tokenEstimate: TokenEstimate, recommendedModel: string, chosenModel: string, wasOverride: boolean, overrideReason?: string): Promise<string>;
    /**
     * Update outcome for an entry.
     */
    updateOutcome(id: string, outcome: 'success' | 'failure', costActual?: number): Promise<void>;
    /**
     * Get all history entries.
     */
    getAll(): Promise<HistoryEntry[]>;
    /**
     * Get recent entries.
     */
    getRecent(n?: number): Promise<HistoryEntry[]>;
    /**
     * Get entries for a specific model.
     */
    getByModel(modelName: string): Promise<HistoryEntry[]>;
    /**
     * Get statistics.
     */
    getStatistics(): Promise<{
        totalRecommendations: number;
        overrideRate: number;
        successRate: number;
        modelUsage: Record<string, number>;
        taskTypeDistribution: Record<string, number>;
    }>;
    /**
     * Clear all history.
     */
    clear(): Promise<void>;
}
//# sourceMappingURL=historyStore.d.ts.map