/**
 * Extension Entry Point
 * 
 * Activates the Model Router extension and registers all commands.
 */

import * as vscode from 'vscode';
import { registerRecommendModelCommand } from './commands/recommendModel';
import { registerOpenDashboardCommand } from './commands/openDashboard';
import { registerConfigureModelsCommand } from './commands/configureModels';
import { StatusBarManager } from './ui/statusBar';
import { HistoryStore } from './storage/historyStore';

let statusBarManager: StatusBarManager | undefined;
let historyStore: HistoryStore | undefined;

/**
 * Extension activation.
 */
export function activate(context: vscode.ExtensionContext): void {
    console.log('Model Router for Cursor is activating...');

    // Initialize history store
    historyStore = new HistoryStore(context.globalStorageUri);

    // Initialize status bar
    statusBarManager = new StatusBarManager();
    context.subscriptions.push(statusBarManager);

    // Register commands
    registerRecommendModelCommand(context, statusBarManager, historyStore);
    registerOpenDashboardCommand(context, historyStore);
    registerConfigureModelsCommand(context);

    console.log('Model Router for Cursor is now active');

    // Show ready notification
    vscode.window.setStatusBarMessage('Model Router ready', 3000);
}

/**
 * Extension deactivation.
 */
export function deactivate(): void {
    console.log('Model Router for Cursor is deactivating...');

    if (statusBarManager) {
        statusBarManager.dispose();
    }
}
