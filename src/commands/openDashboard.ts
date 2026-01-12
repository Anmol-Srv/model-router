/**
 * Open Dashboard Command
 * 
 * Opens the Model Router dashboard in a webview panel.
 */

import * as vscode from 'vscode';
import { HistoryStore } from '../storage/historyStore';
import { getAllModels } from '../scoring/modelCatalog';
import { getBenchmarkDate, getBenchmarkSource } from '../data/benchmarkProvider';

/**
 * Dashboard panel manager.
 */
class DashboardPanel {
    public static currentPanel: DashboardPanel | undefined;
    private readonly panel: vscode.WebviewPanel;
    private readonly historyStore: HistoryStore;
    private disposables: vscode.Disposable[] = [];

    private constructor(panel: vscode.WebviewPanel, historyStore: HistoryStore) {
        this.panel = panel;
        this.historyStore = historyStore;

        this.update();

        this.panel.onDidDispose(() => this.dispose(), null, this.disposables);

        this.panel.webview.onDidReceiveMessage(
            async (message) => {
                switch (message.command) {
                    case 'refresh':
                        await this.update();
                        break;
                    case 'clearHistory':
                        await this.historyStore.clear();
                        await this.update();
                        vscode.window.showInformationMessage('History cleared');
                        break;
                }
            },
            null,
            this.disposables
        );
    }

    public static createOrShow(historyStore: HistoryStore): void {
        const column = vscode.window.activeTextEditor
            ? vscode.window.activeTextEditor.viewColumn
            : undefined;

        if (DashboardPanel.currentPanel) {
            DashboardPanel.currentPanel.panel.reveal(column);
            DashboardPanel.currentPanel.update();
            return;
        }

        const panel = vscode.window.createWebviewPanel(
            'modelRouterDashboard',
            'Model Router Dashboard',
            column || vscode.ViewColumn.One,
            {
                enableScripts: true,
                retainContextWhenHidden: true
            }
        );

        DashboardPanel.currentPanel = new DashboardPanel(panel, historyStore);
    }

    private async update(): Promise<void> {
        const models = getAllModels();
        const statistics = await this.historyStore.getStatistics();
        const recentHistory = await this.historyStore.getRecent(20);
        const benchmarkDate = getBenchmarkDate();
        const benchmarkSource = getBenchmarkSource();

        this.panel.webview.html = this.getWebviewContent(
            models,
            statistics,
            recentHistory,
            benchmarkDate,
            benchmarkSource
        );
    }

    private getWebviewContent(
        models: any[],
        statistics: any,
        recentHistory: any[],
        benchmarkDate: string,
        benchmarkSource: string
    ): string {
        return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Model Router Dashboard</title>
  <style>
    :root {
      --bg: var(--vscode-editor-background);
      --fg: var(--vscode-editor-foreground);
      --border: var(--vscode-panel-border);
      --accent: var(--vscode-button-background);
    }
    
    body {
      font-family: var(--vscode-font-family);
      padding: 20px;
      color: var(--fg);
      background: var(--bg);
    }
    
    h1, h2, h3 {
      font-weight: 500;
      margin-bottom: 12px;
    }
    
    .card {
      background: var(--vscode-editorWidget-background);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 16px;
      margin-bottom: 16px;
    }
    
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 12px;
      margin-bottom: 20px;
    }
    
    .stat-card {
      text-align: center;
      padding: 12px;
    }
    
    .stat-value {
      font-size: 24px;
      font-weight: 600;
      color: var(--accent);
    }
    
    .stat-label {
      font-size: 12px;
      opacity: 0.7;
    }
    
    table {
      width: 100%;
      border-collapse: collapse;
    }
    
    th, td {
      text-align: left;
      padding: 8px 12px;
      border-bottom: 1px solid var(--border);
    }
    
    th {
      font-weight: 600;
      opacity: 0.8;
    }
    
    .badge {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 12px;
      font-size: 11px;
      font-weight: 500;
    }
    
    .badge-success { background: #2ea043; color: white; }
    .badge-warning { background: #d29922; color: white; }
    .badge-info { background: #58a6ff; color: white; }
    
    .source-info {
      font-size: 12px;
      opacity: 0.6;
      margin-top: 8px;
    }
    
    button {
      background: var(--accent);
      color: var(--vscode-button-foreground);
      border: none;
      padding: 8px 16px;
      border-radius: 4px;
      cursor: pointer;
      font-size: 13px;
    }
    
    button:hover {
      opacity: 0.9;
    }
    
    .header-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
    }
  </style>
</head>
<body>
  <div class="header-row">
    <h1>🎯 Model Router Dashboard</h1>
    <div>
      <button onclick="refresh()">↻ Refresh</button>
    </div>
  </div>
  
  <div class="stats-grid">
    <div class="card stat-card">
      <div class="stat-value">${statistics.totalRecommendations}</div>
      <div class="stat-label">Total Recommendations</div>
    </div>
    <div class="card stat-card">
      <div class="stat-value">${Math.round(statistics.overrideRate * 100)}%</div>
      <div class="stat-label">Override Rate</div>
    </div>
    <div class="card stat-card">
      <div class="stat-value">${Math.round(statistics.successRate * 100)}%</div>
      <div class="stat-label">Success Rate</div>
    </div>
    <div class="card stat-card">
      <div class="stat-value">${models.filter(m => m.enabled).length}</div>
      <div class="stat-label">Enabled Models</div>
    </div>
  </div>
  
  <div class="card">
    <h2>📊 Model Catalog</h2>
    <table>
      <thead>
        <tr>
          <th>Model</th>
          <th>Provider</th>
          <th>SWE-bench</th>
          <th>Context</th>
          <th>Input $/1M</th>
          <th>Output $/1M</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        ${models.map(m => `
          <tr>
            <td><strong>${m.displayName}</strong></td>
            <td>${m.provider}</td>
            <td>${m.benchmarks.swebench_verified ? (m.benchmarks.swebench_verified * 100).toFixed(1) + '%' : 'N/A'}</td>
            <td>${(m.context_window_tokens / 1000).toFixed(0)}K</td>
            <td>$${m.pricing.input_per_1m.toFixed(2)}</td>
            <td>$${m.pricing.output_per_1m.toFixed(2)}</td>
            <td>
              <span class="badge ${m.enabled ? 'badge-success' : 'badge-warning'}">
                ${m.enabled ? 'Enabled' : 'Disabled'}
              </span>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
    <div class="source-info">
      Data updated: ${benchmarkDate} • Source: <a href="${benchmarkSource}">${benchmarkSource}</a>
    </div>
  </div>
  
  <div class="card">
    <h2>📜 Recent History</h2>
    ${recentHistory.length === 0 ? '<p>No recommendations yet.</p>' : `
      <table>
        <thead>
          <tr>
            <th>Time</th>
            <th>Task Type</th>
            <th>Recommended</th>
            <th>Chosen</th>
            <th>Override</th>
            <th>Outcome</th>
          </tr>
        </thead>
        <tbody>
          ${recentHistory.reverse().slice(0, 10).map(h => `
            <tr>
              <td>${new Date(h.timestamp).toLocaleString()}</td>
              <td><span class="badge badge-info">${h.taskType}</span></td>
              <td>${h.recommendedModel}</td>
              <td>${h.chosenModel}</td>
              <td>${h.wasOverride ? '✓' : '—'}</td>
              <td>
                <span class="badge ${h.outcome === 'success' ? 'badge-success' : h.outcome === 'failure' ? 'badge-warning' : 'badge-info'}">
                  ${h.outcome}
                </span>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `}
    <div style="margin-top: 12px;">
      <button onclick="clearHistory()">Clear History</button>
    </div>
  </div>
  
  <script>
    const vscode = acquireVsCodeApi();
    
    function refresh() {
      vscode.postMessage({ command: 'refresh' });
    }
    
    function clearHistory() {
      if (confirm('Are you sure you want to clear all history?')) {
        vscode.postMessage({ command: 'clearHistory' });
      }
    }
  </script>
</body>
</html>`;
    }

    public dispose(): void {
        DashboardPanel.currentPanel = undefined;
        this.panel.dispose();

        while (this.disposables.length) {
            const d = this.disposables.pop();
            if (d) {
                d.dispose();
            }
        }
    }
}

/**
 * Register the open dashboard command.
 */
export function registerOpenDashboardCommand(
    context: vscode.ExtensionContext,
    historyStore: HistoryStore
): void {
    const command = vscode.commands.registerCommand(
        'modelRouter.openDashboard',
        () => {
            DashboardPanel.createOrShow(historyStore);
        }
    );

    context.subscriptions.push(command);
}
