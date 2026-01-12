"use strict";
/**
 * Status Bar Manager
 *
 * Manages the status bar item showing the current recommendation.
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
exports.StatusBarManager = void 0;
const vscode = __importStar(require("vscode"));
class StatusBarManager {
    statusBarItem;
    currentRecommendation;
    constructor() {
        this.statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
        this.statusBarItem.command = 'modelRouter.recommendModel';
        this.statusBarItem.tooltip = 'Click to get model recommendation';
        this.reset();
        this.statusBarItem.show();
    }
    /**
     * Reset to default state.
     */
    reset() {
        this.statusBarItem.text = '$(hubot) Model Router';
        this.statusBarItem.tooltip = 'Click to get model recommendation';
        this.statusBarItem.backgroundColor = undefined;
        this.currentRecommendation = undefined;
    }
    /**
     * Update with a new recommendation.
     */
    updateRecommendation(result) {
        this.currentRecommendation = result;
        const model = result.bestModel.model;
        const confidence = result.confidence;
        // Choose icon based on confidence
        let icon = '$(check)';
        if (confidence < 0.5) {
            icon = '$(warning)';
        }
        else if (confidence >= 0.8) {
            icon = '$(star)';
        }
        this.statusBarItem.text = `${icon} ${model.displayName}`;
        // Tooltip with details
        const costStr = `$${result.bestModel.costEstimate.totalCost.toFixed(4)}`;
        this.statusBarItem.tooltip = new vscode.MarkdownString(`**Recommended Model:** ${model.displayName}\n\n` +
            `- Provider: ${model.provider}\n` +
            `- Confidence: ${Math.round(confidence * 100)}%\n` +
            `- Estimated Cost: ${costStr}\n\n` +
            `_Click to see full recommendation_`);
        // Color-code based on confidence
        if (confidence < 0.5) {
            this.statusBarItem.backgroundColor = new vscode.ThemeColor('statusBarItem.warningBackground');
        }
        else {
            this.statusBarItem.backgroundColor = undefined;
        }
    }
    /**
     * Show loading state.
     */
    showLoading() {
        this.statusBarItem.text = '$(loading~spin) Analyzing...';
        this.statusBarItem.tooltip = 'Analyzing task for model recommendation';
    }
    /**
     * Show error state.
     */
    showError(message) {
        this.statusBarItem.text = '$(error) Router Error';
        this.statusBarItem.tooltip = message;
        this.statusBarItem.backgroundColor = new vscode.ThemeColor('statusBarItem.errorBackground');
    }
    /**
     * Get current recommendation if any.
     */
    getCurrentRecommendation() {
        return this.currentRecommendation;
    }
    /**
     * Dispose the status bar item.
     */
    dispose() {
        this.statusBarItem.dispose();
    }
}
exports.StatusBarManager = StatusBarManager;
//# sourceMappingURL=statusBar.js.map