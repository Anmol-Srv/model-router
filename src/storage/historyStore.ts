/**
 * History Store
 * 
 * Stores recommendation history and outcomes locally.
 */

import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import { HistoryEntry, TokenEstimate, ComplexityBucket, TaskType } from '../types';

const MAX_HISTORY_ENTRIES = 1000;

export class HistoryStore {
    private storageUri: vscode.Uri;
    private historyFilePath: string;
    private entries: HistoryEntry[] = [];
    private loaded = false;

    constructor(storageUri: vscode.Uri) {
        this.storageUri = storageUri;
        this.historyFilePath = path.join(storageUri.fsPath, 'history.json');
    }

    /**
     * Ensure storage directory exists.
     */
    private async ensureStorageDir(): Promise<void> {
        try {
            await vscode.workspace.fs.createDirectory(this.storageUri);
        } catch {
            // Directory may already exist
        }
    }

    /**
     * Load history from disk.
     */
    async load(): Promise<void> {
        if (this.loaded) {
            return;
        }

        await this.ensureStorageDir();

        try {
            const content = fs.readFileSync(this.historyFilePath, 'utf8');
            this.entries = JSON.parse(content);
            this.loaded = true;
        } catch {
            // No history file yet or parse error
            this.entries = [];
            this.loaded = true;
        }
    }

    /**
     * Save history to disk.
     */
    async save(): Promise<void> {
        await this.ensureStorageDir();

        // Trim to max entries
        if (this.entries.length > MAX_HISTORY_ENTRIES) {
            this.entries = this.entries.slice(-MAX_HISTORY_ENTRIES);
        }

        fs.writeFileSync(
            this.historyFilePath,
            JSON.stringify(this.entries, null, 2),
            'utf8'
        );
    }

    /**
     * Add a new history entry.
     */
    async addEntry(entry: Omit<HistoryEntry, 'id'>): Promise<string> {
        await this.load();

        const id = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        const fullEntry: HistoryEntry = { ...entry, id };

        this.entries.push(fullEntry);
        await this.save();

        return id;
    }

    /**
     * Record a recommendation.
     */
    async recordRecommendation(
        taskType: TaskType,
        complexity: ComplexityBucket,
        tokenEstimate: TokenEstimate,
        recommendedModel: string,
        chosenModel: string,
        wasOverride: boolean,
        overrideReason?: string
    ): Promise<string> {
        return this.addEntry({
            timestamp: new Date().toISOString(),
            taskType,
            complexity,
            tokenEstimate,
            recommendedModel,
            chosenModel,
            wasOverride,
            overrideReason,
            outcome: 'unknown'
        });
    }

    /**
     * Update outcome for an entry.
     */
    async updateOutcome(id: string, outcome: 'success' | 'failure', costActual?: number): Promise<void> {
        await this.load();

        const entry = this.entries.find(e => e.id === id);
        if (entry) {
            entry.outcome = outcome;
            if (costActual !== undefined) {
                entry.costActual = costActual;
            }
            await this.save();
        }
    }

    /**
     * Get all history entries.
     */
    async getAll(): Promise<HistoryEntry[]> {
        await this.load();
        return [...this.entries];
    }

    /**
     * Get recent entries.
     */
    async getRecent(n: number = 10): Promise<HistoryEntry[]> {
        await this.load();
        return this.entries.slice(-n);
    }

    /**
     * Get entries for a specific model.
     */
    async getByModel(modelName: string): Promise<HistoryEntry[]> {
        await this.load();
        return this.entries.filter(
            e => e.recommendedModel === modelName || e.chosenModel === modelName
        );
    }

    /**
     * Get statistics.
     */
    async getStatistics(): Promise<{
        totalRecommendations: number;
        overrideRate: number;
        successRate: number;
        modelUsage: Record<string, number>;
        taskTypeDistribution: Record<string, number>;
    }> {
        await this.load();

        const total = this.entries.length;
        const overrides = this.entries.filter(e => e.wasOverride).length;
        const withOutcome = this.entries.filter(e => e.outcome !== 'unknown');
        const successes = withOutcome.filter(e => e.outcome === 'success').length;

        const modelUsage: Record<string, number> = {};
        const taskTypeDistribution: Record<string, number> = {};

        for (const entry of this.entries) {
            const model = entry.chosenModel;
            modelUsage[model] = (modelUsage[model] || 0) + 1;

            const task = entry.taskType;
            taskTypeDistribution[task] = (taskTypeDistribution[task] || 0) + 1;
        }

        return {
            totalRecommendations: total,
            overrideRate: total > 0 ? overrides / total : 0,
            successRate: withOutcome.length > 0 ? successes / withOutcome.length : 0,
            modelUsage,
            taskTypeDistribution
        };
    }

    /**
     * Clear all history.
     */
    async clear(): Promise<void> {
        this.entries = [];
        await this.save();
    }
}
