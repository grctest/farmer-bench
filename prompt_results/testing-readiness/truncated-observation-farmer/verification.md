# Verification

## Fixed setup

- Seed 42 (prompt suggests `--seed 1`; the truncation pipeline is deterministic and seed-independent), current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime: **not re-probed**. No test suite, check chain, dispatcher probe, model provider or lat CLI was run. Evidence is source + committed artifacts only.

## What was verified

- `buildDayPrompt` defaults to a 12,000-character observation budget and applies the trim steps (`src/farmbench/providers/prompt.ts:494-497`, `:670-820`).
- `MIN_USABLE_PROMPT_CHARS = 4_000` and the floor cut (`src/farmbench/providers/session.ts:262`, `:438-446`; `src/farmbench/providers/prompt.ts:875-895`).
- `truncatePromptToFloor` keeps a marker, up to 8 critical alerts, 8 nearest deadlines and their enabling tools (`src/farmbench/providers/prompt.ts:375-481`).
- `ALERT_SEVERITY_PRIORITY` now ranks `critical` first (`src/farmbench/engine/observe-alerts.ts:4066-4075`); `capAlertsByPriority` uses it (`:4031-4040`).
- `selectPromptAlerts` ranks by priority then id and dedupes (`src/farmbench/providers/prompt.ts:273-296`).
- `visibleToolNames` pushes enabling tools before expansion/tail and slices at 200 (`src/farmbench/providers/prompt.ts:324-360`).
- The prompt notice trim is `value.notices.slice(-25)` (`src/farmbench/providers/prompt.ts:694-700`), while the observation notice cap is actionable-first at 100 (`src/farmbench/engine/observe-views.ts:31`, `:4542-4573`).
- `MAX_PROMPT_TOOL_NAMES` is module-local (`src/farmbench/providers/prompt.ts:210-212`) but linked from `lat.md/providers.md:61`.
- `availableToolsForState` is at `src/farmbench/tools/registry.ts:955` (imported/called by `src/farmbench/runner/dispatcher.ts:64`, `:525`).
- Transcript records bound large results with `truncated/bytes/limit/digest/critical/preview` (`src/farmbench/runner/dispatcher-transcript.ts:261`, `:278`; `lat.md/runner-internals.md#Turn transcripts`).

## What was not verified

- No provider run, so the rendered prompt length and truncation order were read, not measured.
- No harness run to reproduce a dropped-notice scenario.
- No invariant sweep executed.

## Queries used (rg/grep equivalents)

- `buildDayPrompt|truncatePromptToFloor|visibleToolNames|selectPromptAlerts|MAX_PROMPT` in `src/farmbench/providers/prompt.ts`.
- `alertPriority|capAlertsByPriority|ALERT_SEVERITY_PRIORITY` in `src/farmbench/engine/observe-alerts.ts`.
- `MAX_OBSERVED_NOTICES|actionableNotices` in `src/farmbench/engine/observe-views.ts`.
- `MIN_USABLE_PROMPT_CHARS|maxObservationChars` in `src/farmbench/providers/session.ts`.
- `availableToolsForState` under `src/farmbench`.
- `truncated|boundToolResultData|recordTranscriptEntry` in `src/farmbench/runner`.
- `remediation-state` under `lat.md/`.

## Evidence summary

| Claim | Class | Location |
| --- | --- | --- |
| Critical ranks first | source-verified | `src/farmbench/engine/observe-alerts.ts:4066-4075` |
| Tool slice is enabling-first, 200 cap | source-verified | `src/farmbench/providers/prompt.ts:324-360` |
| Prompt notice cap is newest-25 | source-verified | `src/farmbench/providers/prompt.ts:694-700` |
| Observation notice cap is actionable-first | source-verified | `src/farmbench/engine/observe-views.ts:4542-4573` |
| Floor is 4,000 chars | source-verified | `src/farmbench/providers/session.ts:262` |
| Truncated view is recorded | source-verified | `src/farmbench/runner/dispatcher-transcript.ts:261-278` |

Evidence classes: source-verified for all findings; runtime-probed none; committed-artifact none; historical none.
