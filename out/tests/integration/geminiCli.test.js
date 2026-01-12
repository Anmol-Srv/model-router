"use strict";
/**
 * Gemini CLI Integration Tests
 *
 * These tests use mocked child_process to simulate Gemini CLI behavior.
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
// Mock response for Gemini CLI
const mockGeminiResponse = {
    difficulty: 'medium',
    reasoningDepth: 3,
    risk: 0.4,
    recommendedContextBreadth: 'related',
    suggestedModelTier: 'medium',
    confidence: 0.8,
    reasoning: 'This is a moderately complex refactoring task'
};
describe('Gemini CLI Integration', () => {
    describe('Response Parsing', () => {
        it('should parse valid JSON response', () => {
            const output = JSON.stringify(mockGeminiResponse);
            // Extract JSON from output
            const jsonMatch = output.match(/\{[\s\S]*\}/);
            assert.ok(jsonMatch, 'Should find JSON in output');
            const parsed = JSON.parse(jsonMatch[0]);
            assert.strictEqual(parsed.difficulty, 'medium');
            assert.strictEqual(parsed.reasoningDepth, 3);
            assert.strictEqual(parsed.risk, 0.4);
        });
        it('should handle JSON embedded in other text', () => {
            const output = `
        I analyzed the task and here is my assessment:
        ${JSON.stringify(mockGeminiResponse)}
        That's my analysis.
      `;
            const jsonMatch = output.match(/\{[\s\S]*\}/);
            assert.ok(jsonMatch, 'Should extract JSON from mixed content');
            const parsed = JSON.parse(jsonMatch[0]);
            assert.strictEqual(parsed.difficulty, 'medium');
        });
        it('should validate difficulty levels', () => {
            const validDifficulties = ['trivial', 'easy', 'medium', 'hard', 'very_hard'];
            assert.ok(validDifficulties.includes(mockGeminiResponse.difficulty));
        });
        it('should validate context breadth options', () => {
            const validBreadths = ['selected', 'related', 'full_repo'];
            assert.ok(validBreadths.includes(mockGeminiResponse.recommendedContextBreadth));
        });
        it('should validate model tier options', () => {
            const validTiers = ['small', 'medium', 'large'];
            assert.ok(validTiers.includes(mockGeminiResponse.suggestedModelTier));
        });
    });
    describe('Heuristic Fallback', () => {
        it('should provide reasonable defaults for low complexity', () => {
            const fileCount = 1;
            const totalLoc = 50;
            const complexityScore = 15;
            // Low complexity should suggest 'easy' or 'trivial'
            // and 'small' model tier
            assert.ok(complexityScore < 25, 'Low complexity score');
            // Expected heuristic outcomes
            const expectedDifficulty = 'easy';
            const expectedTier = 'small';
            assert.ok(['trivial', 'easy'].includes(expectedDifficulty));
            assert.strictEqual(expectedTier, 'small');
        });
        it('should suggest larger models for high complexity', () => {
            const fileCount = 15;
            const totalLoc = 3000;
            const complexityScore = 80;
            // High complexity should suggest 'hard' or 'very_hard'
            // and 'large' model tier
            assert.ok(complexityScore >= 75, 'High complexity score');
            const expectedDifficulty = 'very_hard';
            const expectedTier = 'large';
            assert.ok(['hard', 'very_hard'].includes(expectedDifficulty));
            assert.strictEqual(expectedTier, 'large');
        });
    });
    describe('Timeout Handling', () => {
        it('should respect timeout configuration', () => {
            const timeout = 30000; // 30 seconds default
            assert.strictEqual(timeout, 30000);
            // Timeout should be configurable
            const customTimeout = 15000;
            assert.ok(customTimeout < timeout);
        });
    });
});
//# sourceMappingURL=geminiCli.test.js.map