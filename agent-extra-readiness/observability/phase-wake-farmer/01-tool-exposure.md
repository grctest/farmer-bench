# Stage 1 — Tool exposure

## Question

Is the multi-day sleep tool registered, routed by the dispatcher, and callable from a fixed-seed run through the public tool surface?

## Intended contract (docs)

`lat.md/simulation.md#Sleep and multi-day advance` says sleep is the only tool path that can cross multiple days and is bounded and clamped; `lat.md/runner-internals.md#Phase control and reflection` says `parseSleepRequest` parses sleep intent and `criticalAlertIds` promotes critical alerts. `lat.md/tool-plumbing.md#System tool groups` registers clock tools; `lat.md/cli-and-operations.md#Command surface` says the CLI is a thin operator surface over the same dispatcher.

## What works

- `src/farmbench/tools/registry/clock.ts#clockToolEntries` registers `end_phase` (domain `clock`, phase `*`) with `wake_in_days` / `wakeInDays` and `interrupt` validation (clock.ts:36-67) and a read-only wake preview (clock.ts:71-104).
- The generated fallback schema in `src/farmbench/tools/input-schema-fallbacks.json` lists `wake_in_days`, `wakeInDays`, `interrupt`, and `reflect` for `end_phase`, so a native tool caller can express them. Probe: `PROVIDER_VISIBLE_END_PHASE true`, schema keys `["interrupt","reflect","wakeInDays","wake_in_days"]`.
- Routing is live: `src/farmbench/runner/dispatcher.ts:1391-1419` intercepts `name === 'end_phase'` with `result.code === 'OK'`, calls `parseSleepRequest` (dispatcher.ts:1392) and `advanceSleepDays` (dispatcher.ts:1395). `rest_until_fit` is a second live sleep caller at dispatcher.ts:1263-1270.
- Probe `createRun({seed:'1'})` → `availableToolsForState(state,'morning')` contains `end_phase`; `invokeTool(session,'end_phase',{wake_in_days:3,interrupt:'critical'})` returned `ok:true`, `code:'OK'` with a `sleep` payload. `bun run farmbench --help` confirms there is no separate `sleep` command — sleep is intentionally an argument form of `end_phase`.

## What is broken or missing for an AI agent

- No blocking defect at this stage. The tool is exposed and reachable on the default seed-1 path.
- Note for provider-driven runs: `src/farmbench/providers/prompt.ts` publishes a cheat-sheet for common mutations but the sleep arguments are discoverable only from the `end_phase` description/schema; the observation itself carries no hint that a multi-day sleep is available (compare `lat.md/tools.md#Observations`, which lists opportunities and enabling tools for other seams).

## Fix

1. Add a one-line sleep hint to `buildObservation` or the day prompt naming `end_phase` with `wake_in_days` and `interrupt` when the agent has no active work, so a text-only caller discovers the control without reading the schema.

## Evidence citations

`src/farmbench/tools/registry/clock.ts#clockToolEntries:11-136`; `src/farmbench/tools/input-schema-fallbacks.json` (`end_phase` key list); `src/farmbench/runner/dispatcher.ts#invokeToolCore:1391-1419`, `:1263-1270`; probes `expose.ts` (`PROVIDER_VISIBLE_END_PHASE`, `AVAILABLE_MORNING_END_PHASE`) and `explore.ts` (`SLEEP_critical ok=true code=OK`).
