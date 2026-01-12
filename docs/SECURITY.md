# Security & Privacy

This document outlines the security considerations and privacy controls in Model Router for Cursor.

## Data Handling

### What Data Is Collected

Model Router collects the following data **locally**:

- Task classifications (bugfix, refactor, etc.)
- Token estimates
- Recommended and chosen models
- Override decisions
- Optional success/failure outcomes

**This data never leaves your machine** unless you explicitly opt-in to external services.

### Where Data Is Stored

- **History**: `~/.vscode/globalStorage/model-router-cursor/history.json`
- **No cloud sync**: Data is not synced to VS Code Settings Sync

## File Handling

### Files Excluded by Default

The following files are automatically excluded from context collection to prevent accidental exposure of sensitive data:

- `.env`, `.env.local`, `.env.production`, `.env.development`
- `id_rsa`, `id_ed25519` (SSH keys)
- `*.pem`, `*.key` (Certificates and keys)
- `credentials.json`, `secrets.yaml`, `secrets.json`

### Secret Detection

Content is scanned for patterns that may indicate secrets:

- `api[_-]?key`
- `secret[_-]?key`
- `password`
- `token`
- `private[_-]?key`
- `aws[_-]?access`
- `credentials`

Files containing these patterns are flagged (but currently not redacted automatically).

## External Services

### Gemini CLI

When `useGeminiCli` is enabled (default: true):

- **What is sent**: Task prompt and a summary of context (file count, LOC, complexity)
- **What is NOT sent**: Full file contents
- **Control**: Set `modelRouter.noExternalContext: true` to disable completely

> ⚠️ **Warning**: Gemini CLI behavior depends on your local Gemini CLI configuration. Review Gemini CLI's privacy policy and settings.

### OpenAI/Anthropic/Google APIs

Model Router does **NOT** directly call any LLM APIs. It only recommends which model to use. The actual API calls are made by Cursor itself.

## Privacy Modes

### No External Context Mode

Enable with:
```json
{
  "modelRouter.noExternalContext": true
}
```

When enabled:
- Gemini CLI is not called
- All analysis is done locally using heuristics
- No task information is sent externally

### Minimal Telemetry

All telemetry is local-only by default. There is no opt-in to send telemetry to external servers.

## Recommendations

1. **Review excluded files**: Add any project-specific sensitive files to your `.gitignore`
2. **Use no-external-context mode** for sensitive codebases
3. **Review Gemini CLI configuration** if you enable it
4. **Clear history periodically** if you work on sensitive projects

## Clearing Data

### Clear History

From the dashboard:
1. Open `Model Router: Open Dashboard`
2. Click "Clear History"

Or manually delete:
```bash
rm ~/.vscode/globalStorage/model-router-cursor/history.json
```

### Disable Data Collection

Set in settings:
```json
{
  "modelRouter.noExternalContext": true,
  "modelRouter.useGeminiCli": false
}
```

## Security Contacts

For security concerns, please open an issue on the repository or contact the maintainers directly.
