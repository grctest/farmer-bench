# Reachability and replay evidence

## What the design promises

- `lat.md/providers.md#Agent observability`: on overflow `truncatePromptToFloor` retains dropped critical alerts with enabling tools, and `PromptWindow` publishes their deduplicated ids as `droppedCriticalEnablingTools`, so a dropped count cannot hide an unreachable remedy.
- `lat.md/runner-internals.md#Turn transcripts`: a turn record keeps the prompt fingerprint and window evidence for replay.
- `lat.md/providers.md#Fidelity and perturbation`: observability changes what the model sees, never canonical state.

## What the code does (source-verified)

- `PromptWindow` (prompt.ts:60-90) carries `droppedCriticalAlertIds`, `droppedDeadlineAlertIds`, `droppedCriticalEnablingTools`, `unobservableCriticalAlerts`, `trimmedSections`, `criticalAlertsDropped`, `alertsDropped`, `truncated`, `overflow` and optional `promptContentHash`.
- `runProviderDay` copies those fields into every `TranscriptEntry` as `windowEvidence` (session.ts:762-793), including on the `context_overflow` entry (807-830, 1150-1179), so replay can see exactly what was trimmed.
- With non-`full` observability, `buildDayPrompt` separately lists critical alerts that the observability transform removed (`unobservableCriticalAlerts`, capped at 8) with `presentInPrompt: false` and their enabling tool, so a "missing" level cannot silently hide a critical item.
- The floor JSON's `criticalEnablingTools` is capped at `MAX_PROMPT_ALERTS` (25) and the window field at `MAX_DROPPED_CRITICAL_ALERT_IDS` (8).

## Verdict

PASS WITH NOTE. Reachability is preserved for the buried alert itself (id, cause, deadline, enablingTool) and for up to 25 distinct enabling tools in the floor payload; the *window record* only publishes 8 of them. With more than 8 distinct critical enabling tools, an auditor reading the window cannot tell which remedy ids were dropped. Fix: stop slicing `droppedCriticalEnablingTools` (or cap it at the same 25 and document the cap in `lat.md/providers.md`).
