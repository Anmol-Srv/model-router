/**
 * Model Catalog Module
 * 
 * Loads and manages the model catalog with filtering
 * and context window validation.
 */

import * as fs from 'fs';
import * as path from 'path';
import { ModelCatalog, ModelDefinition, TaskType } from '../types';

let cachedCatalog: ModelCatalog | null = null;

/**
 * Get the path to the model catalog.
 * Path goes from out/src/scoring -> project root -> data/models.json
 */
function getCatalogPath(): string {
    return path.join(__dirname, '..', '..', '..', 'data', 'models.json');
}

/**
 * Load the model catalog from disk.
 */
export function loadModelCatalog(): ModelCatalog {
    if (cachedCatalog) {
        return cachedCatalog;
    }

    try {
        const catalogPath = getCatalogPath();
        const content = fs.readFileSync(catalogPath, 'utf8');
        cachedCatalog = JSON.parse(content) as ModelCatalog;
        return cachedCatalog;
    } catch (error) {
        console.error('Failed to load model catalog:', error);
        return { models: [] };
    }
}

/**
 * Get all models from the catalog.
 */
export function getAllModels(): ModelDefinition[] {
    return loadModelCatalog().models;
}

/**
 * Get only enabled models.
 */
export function getEnabledModels(): ModelDefinition[] {
    return getAllModels().filter(m => m.enabled);
}

/**
 * Get a specific model by name.
 */
export function getModel(name: string): ModelDefinition | undefined {
    return getAllModels().find(m => m.name.toLowerCase() === name.toLowerCase());
}

/**
 * Get models that can fit the given token count.
 */
export function getModelsThatFit(
    tokenCount: number,
    margin: number = 0.85
): ModelDefinition[] {
    return getEnabledModels().filter(
        m => tokenCount <= m.context_window_tokens * margin
    );
}

/**
 * Get models that are strong for a specific task type.
 */
export function getModelsForTask(taskType: TaskType): ModelDefinition[] {
    return getEnabledModels().filter(
        m => m.strengths.includes(taskType as any) // Type assertion needed
    );
}

/**
 * Get models that are weak for a specific task type.
 */
export function getModelsWeakForTask(taskType: TaskType): ModelDefinition[] {
    return getEnabledModels().filter(
        m => m.weaknesses.includes(taskType as any)
    );
}

/**
 * Get models from a specific provider.
 */
export function getModelsByProvider(provider: string): ModelDefinition[] {
    return getEnabledModels().filter(
        m => m.provider.toLowerCase() === provider.toLowerCase()
    );
}

/**
 * Get models sorted by benchmark score (descending).
 */
export function getModelsByQuality(): ModelDefinition[] {
    return getEnabledModels()
        .filter(m => m.benchmarks.swebench_verified !== undefined)
        .sort((a, b) =>
            (b.benchmarks.swebench_verified || 0) - (a.benchmarks.swebench_verified || 0)
        );
}

/**
 * Get models sorted by cost (ascending).
 */
export function getModelsByCost(): ModelDefinition[] {
    return getEnabledModels().sort((a, b) => {
        const costA = a.pricing.input_per_1m + a.pricing.output_per_1m;
        const costB = b.pricing.input_per_1m + b.pricing.output_per_1m;
        return costA - costB;
    });
}

/**
 * Get models sorted by context window size (descending).
 */
export function getModelsByContextSize(): ModelDefinition[] {
    return getEnabledModels().sort(
        (a, b) => b.context_window_tokens - a.context_window_tokens
    );
}

/**
 * Clear cached catalog data.
 */
export function clearCatalogCache(): void {
    cachedCatalog = null;
}

/**
 * Get catalog last updated date.
 */
export function getCatalogDate(): string {
    return loadModelCatalog().lastUpdated || 'unknown';
}

/**
 * Calculate estimated cost for a model given token counts.
 */
export function estimateModelCost(
    model: ModelDefinition,
    inputTokens: number,
    outputTokens: number
): { inputCost: number; outputCost: number; totalCost: number } {
    const inputCost = (inputTokens / 1_000_000) * model.pricing.input_per_1m;
    const outputCost = (outputTokens / 1_000_000) * model.pricing.output_per_1m;
    const totalCost = inputCost + outputCost;

    return {
        inputCost: Math.round(inputCost * 10000) / 10000,
        outputCost: Math.round(outputCost * 10000) / 10000,
        totalCost: Math.round(totalCost * 10000) / 10000
    };
}
