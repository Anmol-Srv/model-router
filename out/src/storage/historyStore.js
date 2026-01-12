"use strict";
/**
 * History Store
 *
 * Stores recommendation history and outcomes locally.
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.HistoryStore = void 0;
const vscode = __importStar(require("vscode"));
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const MAX_HISTORY_ENTRIES = 1000;
class HistoryStore {
    storageUri;
    historyFilePath;
    entries = [];
    loaded = false;
    constructor(storageUri) {
        this.storageUri = storageUri;
        this.historyFilePath = path.join(storageUri.fsPath, 'history.json');
    }
    /**
     * Ensure storage directory exists.
     */
    async ensureStorageDir() {
        try {
            await vscode.workspace.fs.createDirectory(this.storageUri);
        }
        catch {
            // Directory may already exist
        }
    }
    /**
     * Load history from disk.
     */
    async load() {
        if (this.loaded) {
            return;
        }
        await this.ensureStorageDir();
        try {
            const content = fs.readFileSync(this.historyFilePath, 'utf8');
            this.entries = JSON.parse(content);
            this.loaded = true;
        }
        catch {
            // No history file yet or parse error
            this.entries = [];
            this.loaded = true;
        }
    }
    /**
     * Save history to disk.
     */
    async save() {
        await this.ensureStorageDir();
        // Trim to max entries
        if (this.entries.length > MAX_HISTORY_ENTRIES) {
            this.entries = this.entries.slice(-MAX_HISTORY_ENTRIES);
        }
        fs.writeFileSync(this.historyFilePath, JSON.stringify(this.entries, null, 2), 'utf8');
    }
    /**
     * Add a new history entry.
     */
    async addEntry(entry) {
        await this.load();
        const id = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        const fullEntry = { ...entry, id };
        this.entries.push(fullEntry);
        await this.save();
        return id;
    }
    /**
     * Record a recommendation.
     */
    async recordRecommendation(taskType, complexity, tokenEstimate, recommendedModel, chosenModel, wasOverride, overrideReason) {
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
    async updateOutcome(id, outcome, costActual) {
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
    async getAll() {
        await this.load();
        return [...this.entries];
    }
    /**
     * Get recent entries.
     */
    async getRecent(n = 10) {
        await this.load();
        return this.entries.slice(-n);
    }
    /**
     * Get entries for a specific model.
     */
    async getByModel(modelName) {
        await this.load();
        return this.entries.filter(e => e.recommendedModel === modelName || e.chosenModel === modelName);
    }
    /**
     * Get statistics.
     */
    async getStatistics() {
        await this.load();
        const total = this.entries.length;
        const overrides = this.entries.filter(e => e.wasOverride).length;
        const withOutcome = this.entries.filter(e => e.outcome !== 'unknown');
        const successes = withOutcome.filter(e => e.outcome === 'success').length;
        const modelUsage = {};
        const taskTypeDistribution = {};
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
    async clear() {
        this.entries = [];
        await this.save();
    }
}
exports.HistoryStore = HistoryStore;
//# sourceMappingURL=historyStore.js.map