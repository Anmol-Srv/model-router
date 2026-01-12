# Model Router for Cursor

A Cursor-compatible VS Code extension that recommends the optimal LLM for coding tasks by analyzing context, estimating costs, and computing success probability based on SWE-bench benchmark data.

## Features

- 🎯 **Smart Model Recommendations** - Analyzes your task and context to recommend the best model
- 💰 **Cost Optimization** - Balances quality with cost to find the most cost-effective choice
- 📊 **Benchmark-Backed** - Uses SWE-bench verified scores as the primary quality signal
- 🔧 **Configurable Weights** - Adjust quality, cost, speed, and fit weights to your preferences
- 🤖 **Gemini CLI Integration** - Optional difficulty assessment using Gemini CLI
- 📈 **Local Telemetry** - Track recommendations and outcomes to improve over time

## Installation

1. Clone or download this extension to your local machine
2. Install dependencies:
   ```bash
   npm install
   ```
3. Compile the TypeScript:
   ```bash
   npm run compile
   ```
4. Open the extension folder in VS Code/Cursor
5. Press `F5` to launch the Extension Development Host

## Usage

### Commands

| Command | Description |
|---------|-------------|
| `Model Router: Get Recommendation` | Analyze current context and get a model recommendation |
| `Model Router: Open Dashboard` | View model catalog, statistics, and history |
| `Model Router: Configure Models` | Adjust scoring weights and settings |

### Getting a Recommendation

1. Open a file or select files in your workspace
2. Run `Model Router: Get Recommendation` from the command palette
3. Enter your task description (e.g., "Fix the bug in the login function")
4. Review the recommendation with cost estimate and rationale
5. Select the recommended model or choose an alternative

### Configuration

Open VS Code settings and search for "Model Router" to configure:

| Setting | Default | Description |
|---------|---------|-------------|
| `modelRouter.weights.quality` | 0.4 | Weight for model quality/benchmark score |
| `modelRouter.weights.fit` | 0.2 | Weight for context window fit |
| `modelRouter.weights.speed` | 0.1 | Weight for latency/speed preference |
| `modelRouter.weights.cost` | 0.3 | Weight for cost optimization |
| `modelRouter.maxCostPerRequest` | 0.50 | Maximum cost per request in USD |
| `modelRouter.useGeminiCli` | true | Use Gemini CLI for difficulty assessment |
| `modelRouter.geminiCliPath` | "gemini" | Path to Gemini CLI executable |
| `modelRouter.noExternalContext` | false | Disable sending file contents externally |

## Data Sources

### Benchmarks

- **Source**: [SWE-bench Leaderboard](https://www.swebench.com)
- **Metric**: SWE-bench Verified score (% resolved)
- **Location**: `data/benchmarks/swebench.json`

To update benchmark data:
```bash
npm run benchmarks:update
```

### Pricing

- **OpenAI**: [Official Pricing](https://openai.com/api/pricing)
- **Anthropic**: [Official Pricing](https://anthropic.com/pricing)
- **Google**: [AI Studio Pricing](https://ai.google.dev/pricing)

To update pricing data:
```bash
npm run pricing:update
```

## How It Works

### Scoring Algorithm

For each enabled model, the router computes a utility score:

```
utility = (w_quality × quality_score) 
        + (w_fit × context_fit) 
        + (w_speed × speed_score) 
        - (w_cost × normalized_cost)
```

**Hard Filters** (model rejected if any true):
- Token estimate exceeds 85% of context window
- Estimated cost exceeds `maxCostPerRequest`
- Model is disabled in catalog

**Quality Score**:
- Base: SWE-bench verified score
- Adjusted by task type suitability
- Boosted if model has task as strength
- Penalized if model has task as weakness

**Context Fit**:
- Optimal when using 30-60% of context window
- Penalized when too cramped (>85%) or oversized (<30%)

**Cost Normalization**:
- 0 = most expensive viable model
- 1 = cheapest viable model

## Project Structure

```
model-router-cursor/
├── src/
│   ├── extension.ts          # Entry point
│   ├── commands/             # VS Code commands
│   ├── analysis/             # Token estimation, task classification
│   ├── scoring/              # Model scoring and recommendation
│   ├── gemini/               # Gemini CLI integration
│   ├── ui/                   # Status bar, dashboard
│   └── storage/              # Local history store
├── data/
│   ├── benchmarks/           # SWE-bench snapshots
│   ├── pricing/              # Pricing snapshots
│   └── models.json           # Model catalog
└── tests/                    # Unit and integration tests
```

## Security & Privacy

- **Local-only by default**: All telemetry is stored locally in VS Code storage
- **Secret detection**: Files matching `.env*`, `*key*`, etc. are excluded from context
- **No external context mode**: Set `noExternalContext` to true to prevent sending file contents
- **Gemini CLI**: When enabled, sends task summaries (not full file contents) to Gemini

## Development

```bash
# Install dependencies
npm install

# Compile TypeScript
npm run compile

# Watch mode
npm run watch

# Run tests
npm test

# Lint
npm run lint
```

## License

MIT
