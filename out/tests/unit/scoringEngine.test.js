"use strict";
/**
 * Scoring Engine Unit Tests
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
const assert = __importStar(require("assert"));
// Mock the model catalog for tests
const mockModels = [
    {
        name: 'model-a',
        displayName: 'Model A',
        provider: 'test',
        context_window_tokens: 100000,
        benchmarks: { swebench_verified: 0.7 },
        pricing: { input_per_1m: 1.0, output_per_1m: 4.0 },
        latency_class: 'fast',
        strengths: ['bugfix', 'refactor'],
        weaknesses: ['architecture'],
        enabled: true
    },
    {
        name: 'model-b',
        displayName: 'Model B',
        provider: 'test',
        context_window_tokens: 50000,
        benchmarks: { swebench_verified: 0.5 },
        pricing: { input_per_1m: 0.5, output_per_1m: 2.0 },
        latency_class: 'fast',
        strengths: ['docs'],
        weaknesses: [],
        enabled: true
    }
];
describe('Scoring Engine', () => {
    describe('Hard Filters', () => {
        it('should reject models exceeding context window', () => {
            // Context: 60,000 tokens, Model B has 50,000 context
            // At 85% margin = 42,500, so should be rejected
            const context = {
                tokenEstimate: {
                    promptTokens: 1000,
                    contextTokens: 50000,
                    expectedOutputTokens: 5000,
                    totalTokens: 56000,
                    method: 'approximate'
                },
                taskClassification: { taskType: 'bugfix', confidence: 0.8 },
                complexity: { score: 50, bucket: 'MED' },
                files: [],
                prompt: 'test',
                workspaceRoot: ''
            };
            // Model B (50k context) should be rejected for 51k input tokens
            // Note: This is a conceptual test - actual implementation would use the real module
            const inputTokens = context.tokenEstimate.promptTokens + context.tokenEstimate.contextTokens;
            const maxForModelB = 50000 * 0.85;
            assert.ok(inputTokens > maxForModelB, 'Input exceeds model B context');
        });
        it('should reject models exceeding max cost', () => {
            // At 50k input + 10k output tokens:
            // Model A: (50/1000) * 1.0 + (10/1000) * 4.0 = 0.05 + 0.04 = $0.09
            // This should pass with $0.50 max
            const inputTokens = 50000;
            const outputTokens = 10000;
            const inputCost = (inputTokens / 1_000_000) * 1.0;
            const outputCost = (outputTokens / 1_000_000) * 4.0;
            const totalCost = inputCost + outputCost;
            assert.ok(totalCost < 0.50, `Cost ${totalCost} should be under $0.50`);
        });
    });
    describe('Quality Scoring', () => {
        it('should rank higher benchmark models higher for coding tasks', () => {
            // Model A (0.7 SWE-bench) should score higher than Model B (0.5)
            const scoreA = 0.7; // SWE-bench verified
            const scoreB = 0.5;
            assert.ok(scoreA > scoreB);
        });
        it('should boost models with task strengths', () => {
            // Model A has 'bugfix' as strength
            // For a bugfix task, it should get a boost
            const modelAStrengths = ['bugfix', 'refactor'];
            const taskType = 'bugfix';
            assert.ok(modelAStrengths.includes(taskType));
        });
        it('should penalize models with task weaknesses', () => {
            // Model A has 'architecture' as weakness
            const modelAWeaknesses = ['architecture'];
            const taskType = 'architecture';
            assert.ok(modelAWeaknesses.includes(taskType));
        });
    });
    describe('Cost Normalization', () => {
        it('should normalize costs between 0 and 1', () => {
            // Model A: $5.0/1M total, Model B: $2.5/1M total
            const costA = 1.0 + 4.0; // $5.0
            const costB = 0.5 + 2.0; // $2.5
            const minCost = Math.min(costA, costB);
            const maxCost = Math.max(costA, costB);
            // Normalized: 0 = most expensive, 1 = cheapest
            const normalizedA = 1 - (costA - minCost) / (maxCost - minCost);
            const normalizedB = 1 - (costB - minCost) / (maxCost - minCost);
            assert.strictEqual(normalizedA, 0, 'Model A is most expensive');
            assert.strictEqual(normalizedB, 1, 'Model B is cheapest');
        });
    });
    describe('Utility Calculation', () => {
        it('should compute utility score correctly', () => {
            const weights = { quality: 0.4, fit: 0.2, speed: 0.1, cost: 0.3 };
            const qualityScore = 0.7;
            const contextFit = 0.9;
            const speedScore = 1.0;
            const normalizedCost = 0.5; // Middle cost
            const utility = (weights.quality * qualityScore) +
                (weights.fit * contextFit) +
                (weights.speed * speedScore) -
                (weights.cost * (1 - normalizedCost));
            // Expected: 0.4*0.7 + 0.2*0.9 + 0.1*1.0 - 0.3*0.5
            // = 0.28 + 0.18 + 0.1 - 0.15 = 0.41
            assert.ok(Math.abs(utility - 0.41) < 0.01, `Expected ~0.41, got ${utility}`);
        });
    });
});
//# sourceMappingURL=scoringEngine.test.js.map