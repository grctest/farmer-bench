# Stage 3 — Cap mechanics

## Question

Is the feed really a last-100 slice, and can a burst push a late notice out of it?

## Intended contract (docs)

`lat.md/tools.md#Observations` states "Notice volume is capped" and that the provider loop rebuilds the view per round. `lat.md/runner-internals.md#Observation and result caching` says observations are cached by state identity and bounded result sizing protects prompts. `src/farmbench/engine/observe.ts:41-42` documents `MAX_OBSERVED_NOTICES` as "Maximum notice records exposed to an agent; older notices stay in state."

## What works

- `MAX_OBSERVED_NOTICES = 100` (`src/farmbench/engine/observe.ts:42`), applied as `state.notices.slice(-MAX_OBSERVED_NOTICES)` at line 1007 — a true last-N slice of the append-only notice array, before the id sort at line 1021.
- `--seed 1` trajectory (`noticecap.ts` stage3; standing frost_heater rule adds one notice per night):

| Tick | noticeCount | visible | dropped |
|---|---|---|---|
| 200 | 119 | 100 | 19 |
| 400 | 222 | 100 | 122 |
| 600 | 322 | 100 | 222 |
| 800 | 424 | 100 | 324 |
| 1000 | 528 | 100 | 428 |
| 1200 | 642 | 100 | 542 |
| 1400 | 781 | 100 | 681 |
| 1460 (final) | 822 | 100 | 722 |

- The cap is a **view-only** truncation: `noticeCount` stays `state.notices.length` (822) and the state keeps every notice; `assertStateInvariants` passes at the end. A no-rule baseline season (`explore.ts`) still reaches 453 notices / 100 visible / 353 dropped, so the cap bites on ordinary play, not just the provoked burst.

## What is broken or missing for an AI agent

- A late (older) notice is pushed out as soon as the total passes 100. In the probe the first enabling notice `NOTICE-AUTO-0-1-0` (day 1, tick 4) is dropped from the visible slice by tick 200. The agent cannot request the dropped slice with the same annotated shape; `get_notices` returns raw rows (F2).
- The provider prompt path truncates again: `src/farmbench/providers/prompt.ts#buildDayPrompt:312-319` drops the notice list to `slice(-25)` when the rendered prompt exceeds `maxPromptChars`. `--seed 1` probe (`prompt-trim.ts`) at season end: `window.trimmedSections:['notices','yesterday']`, `overflow:true`, prompt contains **25** notices — so the effective cap in a model run is 25, not 100.
- Because the 100-slice is id-sorted before the prompt's last-25 step (stage 4), the 25 that survive are the last 25 **by id**, not by time or severity.

## Fix

1. Replace the blind `slice(-100)` with a priority-aware selection: since notices have no severity, at minimum retain any notice whose code maps to `noticeEnablingTool`, then fill remaining slots from the newest notices.
2. Make `buildDayPrompt`'s notice trim priority-aware too (keep enabling notices across the 25-item cut), or raise the notice budget when `noticeCount` exceeds the visible count.
3. Export the cap and add an observation option to request a wider annotated window so an agent can recover dropped notices without the raw `get_notices` fallback.

## Evidence citations

`src/farmbench/engine/observe.ts#MAX_OBSERVED_NOTICES:41-42`, `#buildObservation:1006-1021,1231`; `src/farmbench/providers/prompt.ts#buildDayPrompt:312-319,380-407`; `src/farmbench/runner/observability.ts#applyObservability:198-222`; `lat.md/tools.md#Observations`, `lat.md/runner-internals.md#Observation and result caching`; probes `noticecap.out.json#stage3`, `explore.out`, `prompt-trim.out`.
