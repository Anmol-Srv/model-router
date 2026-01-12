# How Metrics Are Computed

This document explains how Model Router computes the various metrics used for model recommendations.

## Token Estimation

Token estimation uses a **Tier B approximation** method based on calibrated character-to-token ratios.

### Calibration Factors

```
tokens ≈ characters / factor
```

| Extension | Factor | Notes |
|-----------|--------|-------|
| .ts, .js  | 3.8    | TypeScript/JavaScript |
| .tsx, .jsx| 3.6    | React files (more tokens due to JSX) |
| .py       | 4.0    | Python |
| .json     | 3.2    | JSON (dense) |
| .md       | 4.2    | Markdown |
| default   | 4.0    | Unknown file types |

### Output Token Estimation

Expected output tokens are estimated based on task type:

| Task Type | Multiplier | Rationale |
|-----------|------------|-----------|
| tests     | 1.8x       | Tests are verbose |
| feature   | 1.5x       | New code generation |
| refactor  | 1.2x       | Rewriting code |
| docs      | 0.8x       | Documentation responses |
| bugfix    | 0.5x       | Focused fixes |

## Task Classification

Task classification uses keyword and pattern matching with priority ordering.

### Keywords by Task Type

- **bugfix**: fix, bug, error, issue, crash, broken, debug
- **refactor**: refactor, cleanup, improve, restructure, simplify
- **feature**: add, implement, create, build, new
- **tests**: test, spec, coverage, mock
- **docs**: document, readme, comment, jsdoc
- **architecture**: migrate, redesign, system, infrastructure
- **performance**: speed, optimize, memory, cache
- **security**: vulnerability, auth, encrypt, sanitize

### Confidence Calculation

```
confidence = min(0.95, 0.3 + (match_density * 0.5))
```

Where `match_density = match_count / (text_length / 100)`

## Complexity Analysis

Complexity is scored from 0-100 based on multiple signals.

### Signal Weights

| Signal | Max Points | Calculation |
|--------|------------|-------------|
| File count | 20 | `min(20, files * 2)` |
| Lines of code | 25 | `min(25, loc / 100)` |
| Dependencies | 15 | `min(15, imports / 5)` |
| Git churn | 10 | `min(10, changed_lines / 50)` |
| Language diversity | 10 | `min(10, (languages - 1) * 5)` |
| Infrastructure patterns | 7 | Dockerfile, K8s, Terraform, etc. |
| Concurrency patterns | 8 | async/await, threads, locks |
| Schema patterns | 5 | Migrations, SQL, ORMs |

### Complexity Buckets

| Score | Bucket |
|-------|--------|
| 0-24  | LOW |
| 25-49 | MED |
| 50-74 | HIGH |
| 75+   | VERY_HIGH |

## Scoring Algorithm

### Component Scores

#### Quality Score (0-1)
```
base = swebench_verified_score
if task in model.strengths: base *= 1.15
if task in model.weaknesses: base *= 0.75
if complexity >= HIGH and base >= 0.6: base *= 1.1
```

#### Context Fit (0-1)
```
utilization = input_tokens / (context_window * 0.85)

if utilization <= 0.3:
  fit = 0.8 + (utilization / 0.3) * 0.2
elif utilization <= 0.6:
  fit = 1.0  # Optimal
elif utilization <= 0.85:
  fit = 1.0 - ((utilization - 0.6) / 0.25) * 0.2
else:
  fit = 0.6 - ((utilization - 0.85) / 0.15) * 0.4
```

#### Speed Score (0-1)
```
fast   = 1.0
medium = 0.6
slow   = 0.3
```

#### Cost Normalization (0-1)
```
normalized = 1 - (model_cost - min_cost) / (max_cost - min_cost)
```
Where 0 = most expensive, 1 = cheapest.

### Utility Score

```
utility = (w_quality * quality)
        + (w_fit * context_fit)
        + (w_speed * speed)
        - (w_cost * (1 - normalized_cost))
```

Default weights:
- quality: 0.4
- fit: 0.2
- speed: 0.1
- cost: 0.3

## Gemini CLI Assessment

When enabled, Gemini CLI provides additional signals:

| Field | Description |
|-------|-------------|
| difficulty | trivial/easy/medium/hard/very_hard |
| reasoningDepth | 1-5 (multi-step reasoning needed) |
| risk | 0-1 (hidden coupling likelihood) |
| recommendedContextBreadth | selected/related/full_repo |
| suggestedModelTier | small/medium/large |

These signals boost or penalize models based on task difficulty alignment.
