/**
 * Pricing Provider Module
 *
 * Loads and provides access to model pricing data from various providers.
 */
import { PricingData, PricingEntry } from '../types';
/**
 * Load pricing data for a specific provider.
 */
export declare function loadPricingData(provider: string): PricingData;
/**
 * Get pricing for a specific model.
 */
export declare function getPricingForModel(modelName: string, provider?: string): PricingEntry | undefined;
/**
 * Calculate cost for a given token count.
 */
export declare function calculateCost(modelName: string, inputTokens: number, outputTokens: number, provider?: string): {
    inputCost: number;
    outputCost: number;
    totalCost: number;
} | undefined;
/**
 * Get all pricing entries from all providers.
 */
export declare function getAllPricing(): PricingEntry[];
/**
 * Get pricing data source and date for a provider.
 */
export declare function getPricingMetadata(provider: string): {
    lastUpdated: string;
    sourceUrl: string;
};
/**
 * Clear cached pricing data.
 */
export declare function clearPricingCache(): void;
/**
 * Get cheapest models by total cost per 1M tokens (input + output).
 */
export declare function getCheapestModels(n?: number): Array<PricingEntry & {
    provider: string;
}>;
//# sourceMappingURL=pricingProvider.d.ts.map