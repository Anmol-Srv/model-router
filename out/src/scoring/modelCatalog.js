"use strict";
/**
 * Model Catalog Module
 *
 * Loads and manages the model catalog with filtering
 * and context window validation.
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
exports.loadModelCatalog = loadModelCatalog;
exports.getAllModels = getAllModels;
exports.getEnabledModels = getEnabledModels;
exports.getModel = getModel;
exports.getModelsThatFit = getModelsThatFit;
exports.getModelsForTask = getModelsForTask;
exports.getModelsWeakForTask = getModelsWeakForTask;
exports.getModelsByProvider = getModelsByProvider;
exports.getModelsByQuality = getModelsByQuality;
exports.getModelsByCost = getModelsByCost;
exports.getModelsByContextSize = getModelsByContextSize;
exports.clearCatalogCache = clearCatalogCache;
exports.getCatalogDate = getCatalogDate;
exports.estimateModelCost = estimateModelCost;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
let cachedCatalog = null;
/**
 * Get the path to the model catalog.
 * Path goes from out/src/scoring -> project root -> data/models.json
 */
function getCatalogPath() {
    return path.join(__dirname, '..', '..', '..', 'data', 'models.json');
}
/**
 * Load the model catalog from disk.
 */
function loadModelCatalog() {
    if (cachedCatalog) {
        return cachedCatalog;
    }
    try {
        const catalogPath = getCatalogPath();
        const content = fs.readFileSync(catalogPath, 'utf8');
        cachedCatalog = JSON.parse(content);
        return cachedCatalog;
    }
    catch (error) {
        console.error('Failed to load model catalog:', error);
        return { models: [] };
    }
}
/**
 * Get all models from the catalog.
 */
function getAllModels() {
    return loadModelCatalog().models;
}
/**
 * Get only enabled models.
 */
function getEnabledModels() {
    return getAllModels().filter(m => m.enabled);
}
/**
 * Get a specific model by name.
 */
function getModel(name) {
    return getAllModels().find(m => m.name.toLowerCase() === name.toLowerCase());
}
/**
 * Get models that can fit the given token count.
 */
function getModelsThatFit(tokenCount, margin = 0.85) {
    return getEnabledModels().filter(m => tokenCount <= m.context_window_tokens * margin);
}
/**
 * Get models that are strong for a specific task type.
 */
function getModelsForTask(taskType) {
    return getEnabledModels().filter(m => m.strengths.includes(taskType) // Type assertion needed
    );
}
/**
 * Get models that are weak for a specific task type.
 */
function getModelsWeakForTask(taskType) {
    return getEnabledModels().filter(m => m.weaknesses.includes(taskType));
}
/**
 * Get models from a specific provider.
 */
function getModelsByProvider(provider) {
    return getEnabledModels().filter(m => m.provider.toLowerCase() === provider.toLowerCase());
}
/**
 * Get models sorted by benchmark score (descending).
 */
function getModelsByQuality() {
    return getEnabledModels()
        .filter(m => m.benchmarks.swebench_verified !== undefined)
        .sort((a, b) => (b.benchmarks.swebench_verified || 0) - (a.benchmarks.swebench_verified || 0));
}
/**
 * Get models sorted by cost (ascending).
 */
function getModelsByCost() {
    return getEnabledModels().sort((a, b) => {
        const costA = a.pricing.input_per_1m + a.pricing.output_per_1m;
        const costB = b.pricing.input_per_1m + b.pricing.output_per_1m;
        return costA - costB;
    });
}
/**
 * Get models sorted by context window size (descending).
 */
function getModelsByContextSize() {
    return getEnabledModels().sort((a, b) => b.context_window_tokens - a.context_window_tokens);
}
/**
 * Clear cached catalog data.
 */
function clearCatalogCache() {
    cachedCatalog = null;
}
/**
 * Get catalog last updated date.
 */
function getCatalogDate() {
    return loadModelCatalog().lastUpdated || 'unknown';
}
/**
 * Calculate estimated cost for a model given token counts.
 */
function estimateModelCost(model, inputTokens, outputTokens) {
    const inputCost = (inputTokens / 1_000_000) * model.pricing.input_per_1m;
    const outputCost = (outputTokens / 1_000_000) * model.pricing.output_per_1m;
    const totalCost = inputCost + outputCost;
    return {
        inputCost: Math.round(inputCost * 10000) / 10000,
        outputCost: Math.round(outputCost * 10000) / 10000,
        totalCost: Math.round(totalCost * 10000) / 10000
    };
}
//# sourceMappingURL=modelCatalog.js.map