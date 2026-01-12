"use strict";
/**
 * Pricing Provider Module
 *
 * Loads and provides access to model pricing data from various providers.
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
exports.loadPricingData = loadPricingData;
exports.getPricingForModel = getPricingForModel;
exports.calculateCost = calculateCost;
exports.getAllPricing = getAllPricing;
exports.getPricingMetadata = getPricingMetadata;
exports.clearPricingCache = clearPricingCache;
exports.getCheapestModels = getCheapestModels;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
let cachedData = {};
/**
 * Get the path to pricing data for a provider.
 */
function getPricingPath(provider) {
    return path.join(__dirname, '..', '..', 'data', 'pricing', `${provider}.json`);
}
/**
 * Load pricing data for a specific provider.
 */
function loadPricingData(provider) {
    if (cachedData[provider]) {
        return cachedData[provider];
    }
    try {
        const dataPath = getPricingPath(provider);
        const content = fs.readFileSync(dataPath, 'utf8');
        cachedData[provider] = JSON.parse(content);
        return cachedData[provider];
    }
    catch (error) {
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
function getPricingForModel(modelName, provider) {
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
function calculateCost(modelName, inputTokens, outputTokens, provider) {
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
function getAllPricing() {
    const providers = ['openai', 'anthropic', 'google', 'deepseek'];
    const allPricing = [];
    for (const provider of providers) {
        const data = loadPricingData(provider);
        allPricing.push(...data.models);
    }
    return allPricing;
}
/**
 * Get pricing data source and date for a provider.
 */
function getPricingMetadata(provider) {
    const data = loadPricingData(provider);
    return {
        lastUpdated: data.lastUpdated,
        sourceUrl: data.sourceUrl
    };
}
/**
 * Clear cached pricing data.
 */
function clearPricingCache() {
    cachedData = {};
}
/**
 * Get cheapest models by total cost per 1M tokens (input + output).
 */
function getCheapestModels(n = 5) {
    const providers = ['openai', 'anthropic', 'google', 'deepseek'];
    const allModels = [];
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
//# sourceMappingURL=pricingProvider.js.map