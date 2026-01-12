/**
 * Pricing Provider Module
 * 
 * Loads and provides access to model pricing data from various providers.
 */

import * as fs from 'fs';
import * as path from 'path';
import { PricingData, PricingEntry } from '../types';

interface ProviderPricingCache {
    [provider: string]: PricingData;
}

let cachedData: ProviderPricingCache = {};

/**
 * Get the path to pricing data for a provider.
 */
function getPricingPath(provider: string): string {
    return path.join(__dirname, '..', '..', 'data', 'pricing', `${provider}.json`);
}

/**
 * Load pricing data for a specific provider.
 */
export function loadPricingData(provider: string): PricingData {
    if (cachedData[provider]) {
        return cachedData[provider];
    }

    try {
        const dataPath = getPricingPath(provider);
        const content = fs.readFileSync(dataPath, 'utf8');
        cachedData[provider] = JSON.parse(content) as PricingData;
        return cachedData[provider];
    } catch (error) {
        console.warn(`Failed to load pricing data for ${provider}:`, error);
        return {
            lastUpdated: 'unknown',
            sourceUrl: '',
            models: []
        };
    }
}

/**
 * Get pricing for a specific model.
 */
export function getPricingForModel(modelName: string, provider?: string): PricingEntry | undefined {
    const providers = provider ? [provider] : ['openai', 'anthropic', 'google', 'deepseek'];

    for (const p of providers) {
        const data = loadPricingData(p);
        const entry = data.models.find(m => m.name.toLowerCase() === modelName.toLowerCase());
        if (entry) {
            return entry;
        }
    }

    return undefined;
}

/**
 * Calculate cost for a given token count.
 */
export function calculateCost(
    modelName: string,
    inputTokens: number,
    outputTokens: number,
    provider?: string
): { inputCost: number; outputCost: number; totalCost: number } | undefined {
    const pricing = getPricingForModel(modelName, provider);

    if (!pricing) {
        return undefined;
    }

    const inputCost = (inputTokens / 1_000_000) * pricing.input_per_1m;
    const outputCost = (outputTokens / 1_000_000) * pricing.output_per_1m;
    const totalCost = inputCost + outputCost;

    return {
        inputCost: Math.round(inputCost * 10000) / 10000,
        outputCost: Math.round(outputCost * 10000) / 10000,
        totalCost: Math.round(totalCost * 10000) / 10000
    };
}

/**
 * Get all pricing entries from all providers.
 */
export function getAllPricing(): PricingEntry[] {
    const providers = ['openai', 'anthropic', 'google', 'deepseek'];
    const allPricing: PricingEntry[] = [];

    for (const provider of providers) {
        const data = loadPricingData(provider);
        allPricing.push(...data.models);
    }

    return allPricing;
}

/**
 * Get pricing data source and date for a provider.
 */
export function getPricingMetadata(provider: string): { lastUpdated: string; sourceUrl: string } {
    const data = loadPricingData(provider);
    return {
        lastUpdated: data.lastUpdated,
        sourceUrl: data.sourceUrl
    };
}

/**
 * Clear cached pricing data.
 */
export function clearPricingCache(): void {
    cachedData = {};
}

/**
 * Get cheapest models by total cost per 1M tokens (input + output).
 */
export function getCheapestModels(n: number = 5): Array<PricingEntry & { provider: string }> {
    const providers = ['openai', 'anthropic', 'google', 'deepseek'];
    const allModels: Array<PricingEntry & { provider: string }> = [];

    for (const provider of providers) {
        const data = loadPricingData(provider);
        for (const model of data.models) {
            allModels.push({ ...model, provider });
        }
    }

    return allModels
        .sort((a, b) => (a.input_per_1m + a.output_per_1m) - (b.input_per_1m + b.output_per_1m))
        .slice(0, n);
}
