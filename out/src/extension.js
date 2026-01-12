"use strict";
/**
 * Extension Entry Point
 *
 * Activates the Model Router extension and registers all commands.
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
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const recommendModel_1 = require("./commands/recommendModel");
const openDashboard_1 = require("./commands/openDashboard");
const configureModels_1 = require("./commands/configureModels");
const statusBar_1 = require("./ui/statusBar");
const historyStore_1 = require("./storage/historyStore");
let statusBarManager;
let historyStore;
/**
 * Extension activation.
 */
function activate(context) {
    console.log('Model Router for Cursor is activating...');
    // Initialize history store
    historyStore = new historyStore_1.HistoryStore(context.globalStorageUri);
    // Initialize status bar
    statusBarManager = new statusBar_1.StatusBarManager();
    context.subscriptions.push(statusBarManager);
    // Register commands
    (0, recommendModel_1.registerRecommendModelCommand)(context, statusBarManager, historyStore);
    (0, openDashboard_1.registerOpenDashboardCommand)(context, historyStore);
    (0, configureModels_1.registerConfigureModelsCommand)(context);
    console.log('Model Router for Cursor is now active');
    // Show ready notification
    vscode.window.setStatusBarMessage('Model Router ready', 3000);
}
/**
 * Extension deactivation.
 */
function deactivate() {
    console.log('Model Router for Cursor is deactivating...');
    if (statusBarManager) {
        statusBarManager.dispose();
    }
}
//# sourceMappingURL=extension.js.map