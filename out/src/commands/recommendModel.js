"use strict";
/**
 * Recommend Model Command
 *
 * Main command that collects context and recommends the best model.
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
exports.registerRecommendModelCommand = registerRecommendModelCommand;
const vscode = __importStar(require("vscode"));
const contextCollector_1 = require("../analysis/contextCollector");
const scoringEngine_1 = require("../scoring/scoringEngine");
const geminiCli_1 = require("../gemini/geminiCli");
/**
 * Get configuration from VS Code settings.
 */
function getConfiguration() {
    const config = vscode.workspace.getConfiguration('modelRouter');
    return {
        weights: {
            quality: config.get('weights.quality', scoringEngine_1.DEFAULT_WEIGHTS.quality),
            fit: config.get('weights.fit', scoringEngine_1.DEFAULT_WEIGHTS.fit),
            speed: config.get('weights.speed', scoringEngine_1.DEFAULT_WEIGHTS.speed),
            cost: config.get('weights.cost', scoringEngine_1.DEFAULT_WEIGHTS.cost)
        },
        maxCostPerRequest: config.get('maxCostPerRequest', 2.00),
        useGeminiCli: config.get('useGeminiCli', true),
        geminiCliPath: config.get('geminiCliPath', 'gemini'),
        geminiCliTimeout: config.get('geminiCliTimeout', 30000),
        noExternalContext: config.get('noExternalContext', false),
        contextWindowMargin: config.get('contextWindowMargin', 0.85)
    };
}
/**
 * Show recommendation in a QuickPick.
 */
async function showRecommendationQuickPick(result, historyStore) {
    const best = result.bestModel;
    const alternatives = result.alternatives;
    const items = [];
    // Recommended model
    items.push({
        label: `$(star) ${best.model.displayName}`,
        description: `$${best.costEstimate.totalCost.toFixed(4)} • ${Math.round(result.confidence * 100)}% confidence`,
        detail: best.rationale.slice(0, 3).join(' • '),
        modelName: best.model.name,
        isRecommended: true
    });
    // Separator
    items.push({
        label: '',
        kind: vscode.QuickPickItemKind.Separator,
        modelName: ''
    });
    // Alternatives
    for (const alt of alternatives) {
        items.push({
            label: `$(chevron-right) ${alt.model.displayName}`,
            description: `$${alt.costEstimate.totalCost.toFixed(4)} • Score: ${alt.utilityScore.toFixed(3)}`,
            detail: `${alt.model.provider} • ${alt.model.latency_class} latency`,
            modelName: alt.model.name
        });
    }
    // Separator
    items.push({
        label: '',
        kind: vscode.QuickPickItemKind.Separator,
        modelName: ''
    });
    // Actions
    items.push({
        label: '$(book) View Full Analysis',
        description: 'Open dashboard with detailed breakdown',
        modelName: '__DASHBOARD__'
    });
    items.push({
        label: '$(info) Why This Model?',
        description: 'Show reasoning details',
        modelName: '__WHY__'
    });
    const selected = await vscode.window.showQuickPick(items, {
        title: 'Model Recommendation',
        placeHolder: 'Select a model to use or view details'
    });
    if (!selected || !selected.modelName) {
        return undefined;
    }
    if (selected.modelName === '__DASHBOARD__') {
        vscode.commands.executeCommand('modelRouter.openDashboard');
        return undefined;
    }
    if (selected.modelName === '__WHY__') {
        // Show detailed reasoning
        const message = (0, scoringEngine_1.formatRecommendation)(result);
        const panel = vscode.window.createOutputChannel('Model Router Analysis');
        panel.clear();
        panel.appendLine(message);
        panel.show();
        return undefined;
    }
    // Record the choice
    const wasOverride = selected.modelName !== best.model.name;
    await historyStore.recordRecommendation(result.analysisContext.taskClassification.taskType, result.analysisContext.complexity.bucket, result.analysisContext.tokenEstimate, best.model.name, selected.modelName, wasOverride, wasOverride ? 'User override' : undefined);
    return selected.modelName;
}
/**
 * Register the recommend model command.
 */
function registerRecommendModelCommand(context, statusBarManager, historyStore) {
    const command = vscode.commands.registerCommand('modelRouter.recommendModel', async () => {
        try {
            // Get prompt from user
            const prompt = await vscode.window.showInputBox({
                prompt: 'What would you like to do?',
                placeHolder: 'e.g., "Fix the bug in the login function" or "Refactor this component"',
                ignoreFocusOut: true
            });
            if (!prompt) {
                return;
            }
            // Show loading state
            statusBarManager.showLoading();
            // Get configuration
            const config = getConfiguration();
            // Collect context
            const analysisContext = await (0, contextCollector_1.collectContext)(prompt);
            const contextSummary = (0, contextCollector_1.getContextSummary)(analysisContext);
            // Get difficulty assessment
            let geminiAssessment;
            if (config.useGeminiCli && !config.noExternalContext) {
                const { assessment } = await (0, geminiCli_1.getDifficultyAssessment)(prompt, contextSummary, {
                    fileCount: analysisContext.files.length,
                    totalLoc: analysisContext.complexity.metrics.totalLoc,
                    complexityScore: analysisContext.complexity.score
                }, config.useGeminiCli, config.geminiCliPath, config.geminiCliTimeout);
                geminiAssessment = assessment;
            }
            // Get recommendation
            const result = (0, scoringEngine_1.getRecommendation)(analysisContext, config.weights, config.maxCostPerRequest, config.contextWindowMargin, geminiAssessment);
            // Update status bar
            statusBarManager.updateRecommendation(result);
            // Show QuickPick
            await showRecommendationQuickPick(result, historyStore);
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'Unknown error';
            statusBarManager.showError(message);
            // Show detailed info in output channel for debugging
            if (message.includes('No viable models')) {
                const panel = vscode.window.createOutputChannel('Model Router Debug');
                panel.clear();
                panel.appendLine('=== Model Router Debug ===');
                panel.appendLine('All models were rejected. Check these common issues:');
                panel.appendLine('');
                panel.appendLine('1. File too large? The active file may exceed context window limits.');
                panel.appendLine('2. Cost too high? Increase modelRouter.maxCostPerRequest in settings.');
                panel.appendLine('3. No active file? Open a source file before running the command.');
                panel.appendLine('');
                panel.appendLine('Try: Open a smaller source file (not a bundled JS or minified file)');
                panel.show();
            }
            vscode.window.showErrorMessage(`Model Router: ${message}`);
        }
    });
    context.subscriptions.push(command);
}
//# sourceMappingURL=recommendModel.js.map