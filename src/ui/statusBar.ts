/**
 * Status Bar Manager
 * 
 * Manages the status bar item showing the current recommendation.
 */

import * as vscode from 'vscode';
import { RecommendationResult } from '../types';

export class StatusBarManager implements vscode.Disposable {
    private statusBarItem: vscode.StatusBarItem;
    private currentRecommendation: RecommendationResult | undefined;

    constructor() {
        this.statusBarItem = vscode.window.createStatusBarItem(
            vscode.StatusBarAlignment.Right,
            100
        );

        this.statusBarItem.command = 'modelRouter.recommendModel';
        this.statusBarItem.tooltip = 'Click to get model recommendation';
        this.reset();
        this.statusBarItem.show();
    }

    /**
     * Reset to default state.
     */
    reset(): void {
        this.statusBarItem.text = '$(hubot) Model Router';
        this.statusBarItem.tooltip = 'Click to get model recommendation';
        this.statusBarItem.backgroundColor = undefined;
        this.currentRecommendation = undefined;
    }

    /**
     * Update with a new recommendation.
     */
    updateRecommendation(result: RecommendationResult): void {
        this.currentRecommendation = result;

        const model = result.bestModel.model;
        const confidence = result.confidence;

        // Choose icon based on confidence
        let icon = '$(check)';
        if (confidence < 0.5) {
            icon = '$(warning)';
        } else if (confidence >= 0.8) {
            icon = '$(star)';
        }

        this.statusBarItem.text = `${icon} ${model.displayName}`;

        // Tooltip with details
        const costStr = `$${result.bestModel.costEstimate.totalCost.toFixed(4)}`;
        this.statusBarItem.tooltip = new vscode.MarkdownString(
            `**Recommended Model:** ${model.displayName}\n\n` +
            `- Provider: ${model.provider}\n` +
            `- Confidence: ${Math.round(confidence * 100)}%\n` +
            `- Estimated Cost: ${costStr}\n\n` +
            `_Click to see full recommendation_`
        );

        // Color-code based on confidence
        if (confidence < 0.5) {
            this.statusBarItem.backgroundColor = new vscode.ThemeColor('statusBarItem.warningBackground');
        } else {
            this.statusBarItem.backgroundColor = undefined;
        }
    }

    /**
     * Show loading state.
     */
    showLoading(): void {
        this.statusBarItem.text = '$(loading~spin) Analyzing...';
        this.statusBarItem.tooltip = 'Analyzing task for model recommendation';
    }

    /**
     * Show error state.
     */
    showError(message: string): void {
        this.statusBarItem.text = '$(error) Router Error';
        this.statusBarItem.tooltip = message;
        this.statusBarItem.backgroundColor = new vscode.ThemeColor('statusBarItem.errorBackground');
    }

    /**
     * Get current recommendation if any.
     */
    getCurrentRecommendation(): RecommendationResult | undefined {
        return this.currentRecommendation;
    }

    /**
     * Dispose the status bar item.
     */
    dispose(): void {
        this.statusBarItem.dispose();
    }
}
