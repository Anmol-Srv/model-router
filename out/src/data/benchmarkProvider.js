"use strict";
/**
 * Benchmark Provider Module
 *
 * Loads and provides access to SWE-bench benchmark data.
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
exports.loadBenchmarkData = loadBenchmarkData;
exports.getBenchmarkForModel = getBenchmarkForModel;
exports.getVerifiedScore = getVerifiedScore;
exports.getAllBenchmarks = getAllBenchmarks;
exports.getBenchmarkDate = getBenchmarkDate;
exports.getBenchmarkSource = getBenchmarkSource;
exports.clearBenchmarkCache = clearBenchmarkCache;
exports.getTopModels = getTopModels;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
let cachedData = null;
/**
 * Get the path to the benchmarks directory.
 */
function getBenchmarksPath() {
    return path.join(__dirname, '..', '..', 'data', 'benchmarks', 'swebench.json');
}
/**
 * Load benchmark data from disk.
 */
function loadBenchmarkData() {
    if (cachedData) {
        return cachedData;
    }
    try {
        const dataPath = getBenchmarksPath();
        const content = fs.readFileSync(dataPath, 'utf8');
        cachedData = JSON.parse(content);
        return cachedData;
    }
    catch (error) {
        console.error('Failed to load benchmark data:', error);
        // Return empty data structure
        return {
            lastUpdated: 'unknown',
            sourceUrl: 'https://www.swebench.com',
            models: []
        };
    }
}
/**
 * Get benchmark entry for a specific model.
 */
function getBenchmarkForModel(modelName) {
    const data = loadBenchmarkData();
    return data.models.find(m => m.name.toLowerCase() === modelName.toLowerCase());
}
/**
 * Get the SWE-bench verified score for a model.
 */
function getVerifiedScore(modelName) {
    const entry = getBenchmarkForModel(modelName);
    return entry?.score_verified;
}
/**
 * Get all benchmark entries.
 */
function getAllBenchmarks() {
    return loadBenchmarkData().models;
}
/**
 * Get benchmark data last updated date.
 */
function getBenchmarkDate() {
    return loadBenchmarkData().lastUpdated;
}
/**
 * Get benchmark data source URL.
 */
function getBenchmarkSource() {
    return loadBenchmarkData().sourceUrl;
}
/**
 * Clear cached data (useful for testing or updates).
 */
function clearBenchmarkCache() {
    cachedData = null;
}
/**
 * Get top N models by verified score.
 */
function getTopModels(n = 5) {
    const models = getAllBenchmarks();
    return models
        .filter(m => m.score_verified !== undefined)
        .sort((a, b) => (b.score_verified || 0) - (a.score_verified || 0))
        .slice(0, n);
}
//# sourceMappingURL=benchmarkProvider.js.map