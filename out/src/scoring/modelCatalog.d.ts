/**
 * Model Catalog Module
 *
 * Loads and manages the model catalog with filtering
 * and context window validation.
 */
import { ModelCatalog, ModelDefinition, TaskType } from '../types';
/**
 * Load the model catalog from disk.
 */
export declare function loadModelCatalog(): ModelCatalog;
/**
 * Get all models from the catalog.
 */
export declare function getAllModels(): ModelDefinition[];
/**
 * Get only enabled models.
 */
export declare function getEnabledModels(): ModelDefinition[];
/**
 * Get a specific model by name.
 */
export declare function getModel(name: string): ModelDefinition | undefined;
/**
 * Get models that can fit the given token count.
 */
export declare function getModelsThatFit(tokenCount: number, margin?: number): ModelDefinition[];
/**
 * Get models that are strong for a specific task type.
 */
export declare function getModelsForTask(taskType: TaskType): ModelDefinition[];
/**
 * Get models that are weak for a specific task type.
 */
export declare function getModelsWeakForTask(taskType: TaskType): ModelDefinition[];
/**
 * Get models from a specific provider.
 */
export declare function getModelsByProvider(provider: string): ModelDefinition[];
/**
 * Get models sorted by benchmark score (descending).
 */
export declare function getModelsByQuality(): ModelDefinition[];
/**
 * Get models sorted by cost (ascending).
 */
export declare function getModelsByCost(): ModelDefinition[];
/**
 * Get models sorted by context window size (descending).
 */
export declare function getModelsByContextSize(): ModelDefinition[];
/**
 * Clear cached catalog data.
 */
export declare function clearCatalogCache(): void;
/**
 * Get catalog last updated date.
 */
export declare function getCatalogDate(): string;
/**
 * Calculate estimated cost for a model given token counts.
 */
export declare function estimateModelCost(model: ModelDefinition, inputTokens: number, outputTokens: number): {
    inputCost: number;
    outputCost: number;
    totalCost: number;
};
//# sourceMappingURL=modelCatalog.d.ts.map