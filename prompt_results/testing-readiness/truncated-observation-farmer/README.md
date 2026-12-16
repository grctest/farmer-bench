# Truncated-observation farmer - testing-readiness record

Prompt: `prompts/testing_prompts/46-truncated-observation-farmer.md` (file 45-58 batch).

Lens: a noisy farm floods notices, tools and alerts so that a critical warning and its enabling tool are pushed past the prompt budget. Persona: an AI agent on one fixed seed (`--seed 1`); no live model provider was invoked.

**Verdict: PASS WITH NOTES.** Critical alerts are severity-ranked and kept through every trim stage, and the truncation floor re-publishes dropped critical ids, deadlines and enabling tools. One real gap remains in the notice cap, which is neither severity-ranked nor the "newest 25" the docs claim.

## Documents

| # | Perception path | Document | Headline |
|---|---|---|---|
| 1 | Alert ceiling | [01-alert-ceiling-and-deadline-floor.md](01-alert-ceiling-and-deadline-floor.md) | Alerts rank critical>high>medium>low, 25 kept plus an 8-alert deadline floor. |
| 2 | Tool budget | [02-tool-name-budget.md](02-tool-name-budget.md) | 200-name slice puts enabling/expansion/information tools first. |
| 3 | Notice cap and character floor | [03-notice-cap-and-character-floor.md](03-notice-cap-and-character-floor.md) | 12,000-char budget, 4,000-char floor, overflow becomes `context_overflow`. |
| 4 | Reachability and replay | [04-reachability-and-replay-evidence.md](04-reachability-and-replay-evidence.md) | Dropped critical enabling tools and unobservable criticals are recorded on the window. |

## Evidence labels

- **source-verified** - read in this checkout (`src/farmbench/providers/prompt.ts`, `session.ts`, `engine/observe*.ts`, `runner/*`).
- **committed-artifact** - `lat.md` sections as committed.
- **runtime-probed** - not run: the perception paths are pure functions over a `ToolSession`, and no targeted test was indispensable; a probe would have to rebuild a full session.
- **historical** - `CHANGELOG.md` entries about prompt-budget trimming.

See [findings-and-fixes.md](findings-and-fixes.md).
