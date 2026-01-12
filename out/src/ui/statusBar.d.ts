/**
 * Status Bar Manager
 *
 * Manages the status bar item showing the current recommendation.
 */
import * as vscode from 'vscode';
import { RecommendationResult } from '../types';
export declare class StatusBarManager implements vscode.Disposable {
    private statusBarItem;
    private currentRecommendation;
    constructor();
    /**
     * Reset to default state.
     */
    reset(): void;
    /**
     * Update with a new recommendation.
     */
    updateRecommendation(result: RecommendationResult): void;
    /**
     * Show loading state.
     */
    showLoading(): void;
    /**
     * Show error state.
     */
    showError(message: string): void;
    /**
     * Get current recommendation if any.
     */
    getCurrentRecommendation(): RecommendationResult | undefined;
    /**
     * Dispose the status bar item.
     */
    dispose(): void;
}
//# sourceMappingURL=statusBar.d.ts.map