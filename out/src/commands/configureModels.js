"use strict";
/**
 * Configure Models Command
 *
 * Opens settings for configuring the model catalog.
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
exports.registerConfigureModelsCommand = registerConfigureModelsCommand;
const vscode = __importStar(require("vscode"));
const modelCatalog_1 = require("../scoring/modelCatalog");
/**
 * Show model configuration QuickPick.
 */
async function showModelConfig() {
    const models = (0, modelCatalog_1.getAllModels)();
    const items = [];
    // Settings section
    items.push({
        label: '$(gear) Open Extension Settings',
        description: 'Configure weights, costs, and preferences',
        action: 'settings'
    });
    items.push({
        label: '$(dashboard) Configure Scoring Weights',
        description: 'Adjust quality, cost, speed, and fit weights',
        action: 'weights'
    });
    items.push({
        label: '',
        kind: vscode.QuickPickItemKind.Separator,
        action: 'toggle'
    });
    // Model toggles
    for (const model of models) {
        const icon = model.enabled ? '$(check)' : '$(circle-slash)';
        const status = model.enabled ? 'Enabled' : 'Disabled';
        items.push({
            label: `${icon} ${model.displayName}`,
            description: `${model.provider} • ${status}`,
            detail: `SWE-bench: ${model.benchmarks.swebench_verified ? (model.benchmarks.swebench_verified * 100).toFixed(1) + '%' : 'N/A'} • Cost: $${(model.pricing.input_per_1m + model.pricing.output_per_1m).toFixed(2)}/1M tokens`,
            action: 'toggle',
            modelName: model.name
        });
    }
    const selected = await vscode.window.showQuickPick(items, {
        title: 'Model Router Configuration',
        placeHolder: 'Select an option to configure'
    });
    if (!selected) {
        return;
    }
    switch (selected.action) {
        case 'settings':
            vscode.commands.executeCommand('workbench.action.openSettings', 'modelRouter');
            break;
        case 'weights':
            await configureWeights();
            break;
        case 'toggle':
            if (selected.modelName) {
                vscode.window.showInformationMessage(`To enable/disable models, edit the models.json file in the extension's data directory.`);
            }
            break;
    }
}
/**
 * Configure scoring weights interactively.
 */
async function configureWeights() {
    const config = vscode.workspace.getConfiguration('modelRouter');
    const weights = [
        { key: 'weights.quality', label: 'Quality Weight', current: config.get('weights.quality', 0.4) },
        { key: 'weights.fit', label: 'Context Fit Weight', current: config.get('weights.fit', 0.2) },
        { key: 'weights.speed', label: 'Speed Weight', current: config.get('weights.speed', 0.1) },
        { key: 'weights.cost', label: 'Cost Weight', current: config.get('weights.cost', 0.3) }
    ];
    const items = weights.map(w => ({
        label: w.label,
        description: `Current: ${w.current}`,
        key: w.key
    }));
    const selected = await vscode.window.showQuickPick(items, {
        title: 'Configure Scoring Weights',
        placeHolder: 'Select a weight to adjust'
    });
    if (!selected) {
        return;
    }
    const newValue = await vscode.window.showInputBox({
        prompt: `Enter new value for ${selected.label} (0.0 - 1.0)`,
        value: String(config.get(selected.key, 0.5)),
        validateInput: (value) => {
            const num = parseFloat(value);
            if (isNaN(num) || num < 0 || num > 1) {
                return 'Please enter a number between 0 and 1';
            }
            return null;
        }
    });
    if (newValue !== undefined) {
        await config.update(selected.key, parseFloat(newValue), vscode.ConfigurationTarget.Global);
        vscode.window.showInformationMessage(`Updated ${selected.label} to ${newValue}`);
    }
}
/**
 * Register the configure models command.
 */
function registerConfigureModelsCommand(context) {
    const command = vscode.commands.registerCommand('modelRouter.configureModelCatalog', showModelConfig);
    context.subscriptions.push(command);
}
//# sourceMappingURL=configureModels.js.map