# blog — Agent Instructions

Real-world **field-note** blog capturing technical problems solved live, with the reproducible guide written as a byproduct. Most posts are authored by agents and published via GitHub.

## Repo layout

- `README.md` — GitHub-friendly homepage and article index table (prepend new posts at top).
- `posts/YYYY-MM-DD-<slug>.md` — article bodies.
- `assets/` — images referenced via relative paths (`../assets/...`).
- `.github/workflows/` — CI/CD publishing pipelines triggered on push.

## Workflow pointers

- **Writing, editing, or reviewing a post** (positioning, author voice, preferences, verification bar, secret redaction, FAQ format): read `docs/agents/writing.md`.
- **Learning loop**: when the user corrects output or states a reusable writing/blog preference (tone, structure, tooling, model choice, formatting), update `docs/agents/writing.md` in place right away — keep one-line rules, merge duplicates — and end the reply with one line: `已记入偏好：<summary>`. Use git history for change tracking rather than adding separate log files.

## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues for `forchain/blog`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five canonical triage labels (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context (`GLOSSARY.md` + `docs/adr/` at the repo root). See `docs/agents/domain.md`.
