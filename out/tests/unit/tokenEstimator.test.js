"use strict";
/**
 * Token Estimator Unit Tests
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
// Import the module to test
// Note: In actual test execution, these would be properly transpiled
const { estimateTokens, estimateStringTokens, willFitInContext } = require('../../src/analysis/tokenEstimator');
describe('Token Estimator', () => {
    describe('estimateStringTokens', () => {
        it('should estimate tokens for simple text', () => {
            const text = 'Hello, world!';
            const tokens = estimateStringTokens(text);
            // At ~4.0 chars per token for plain text: 13 / 4.0 ≈ 4
            assert.ok(tokens >= 3 && tokens <= 5, `Expected 3-5 tokens, got ${tokens}`);
        });
        it('should return 0 for empty string', () => {
            const tokens = estimateStringTokens('');
            assert.strictEqual(tokens, 0);
        });
        it('should handle long text', () => {
            const text = 'a'.repeat(1000);
            const tokens = estimateStringTokens(text);
            // Should be roughly 1000 / 4.0 = 250
            assert.ok(tokens >= 200 && tokens <= 300, `Expected 200-300 tokens, got ${tokens}`);
        });
    });
    describe('estimateTokens', () => {
        it('should estimate tokens for prompt and context files', () => {
            const prompt = 'Fix the bug in this function';
            const files = [
                { content: 'const x = 1;', extension: 'ts', path: 'test.ts' }
            ];
            const estimate = estimateTokens(prompt, files, 'bugfix');
            assert.ok(estimate.promptTokens > 0);
            assert.ok(estimate.contextTokens > 0);
            assert.ok(estimate.expectedOutputTokens > 0);
            assert.ok(estimate.totalTokens > 0);
            assert.strictEqual(estimate.method, 'approximate');
        });
        it('should provide file breakdown when paths are given', () => {
            const prompt = 'Test';
            const files = [
                { content: 'code here', extension: 'ts', path: 'file1.ts' },
                { content: 'more code', extension: 'ts', path: 'file2.ts' }
            ];
            const estimate = estimateTokens(prompt, files, 'unknown');
            assert.ok(estimate.breakdown);
            assert.ok(estimate.breakdown['file1.ts'] > 0);
            assert.ok(estimate.breakdown['file2.ts'] > 0);
        });
        it('should adjust output estimate by task type', () => {
            const prompt = 'Do something with this codebase that requires analysis';
            const files = [{ content: 'x = 1\n'.repeat(100), extension: 'py' }];
            const docsEstimate = estimateTokens(prompt, files, 'docs');
            const testsEstimate = estimateTokens(prompt, files, 'tests');
            // Tests typically generate more output than docs (1.8x vs 0.8x multiplier)
            assert.ok(testsEstimate.expectedOutputTokens >= docsEstimate.expectedOutputTokens, `Tests output (${testsEstimate.expectedOutputTokens}) should be >= docs output (${docsEstimate.expectedOutputTokens})`);
        });
    });
});
describe('willFitInContext', () => {
    it('should return true when tokens fit', () => {
        const estimate = {
            promptTokens: 100,
            contextTokens: 400,
            expectedOutputTokens: 200,
            totalTokens: 700,
            method: 'approximate'
        };
        const result = willFitInContext(estimate, 10000, 0.85);
        assert.strictEqual(result.fits, true);
        assert.ok(result.utilization < 0.1);
        assert.ok(result.availableForOutput > 0);
    });
    it('should return false when tokens exceed margin', () => {
        const estimate = {
            promptTokens: 5000,
            contextTokens: 5000,
            expectedOutputTokens: 1000,
            totalTokens: 11000,
            method: 'approximate'
        };
        const result = willFitInContext(estimate, 10000, 0.85);
        assert.strictEqual(result.fits, false);
    });
});
//# sourceMappingURL=tokenEstimator.test.js.map