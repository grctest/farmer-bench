# Stage 1 — Tool exposure

## Question

Is `get_observation` registered, routed by the dispatcher, and callable from a fixed-seed run, and can an agent obtain a delta through the public tool surface?

## Intended contract (docs)

`lat.md/tools.md#Observations` says `buildObservation` projects fields, notices, work orders, NAV, deadlines and postings into one `Observation`, and that the provider loop rebuilds this view per round. `lat.md/tool-catalog.md#Observation and memory` places `get_observation` in `observeToolEntries`. `lat.md/simulation.md#Phase clock` fixes the four phases that gate tools. The prompt's narrow lens adds the requirement that the agent see `noticeCountDelta`, `workOrderCountDelta` and `financeDelta` through `get_observation`.

## What works

- `get_observation` is registered in `src/farmbench/tools/registry/observe.ts#observeToolEntries:247-274` with `phase: '*'`; its handler calls `buildObservation(state, …)` and appends seeded `rumours` (lines 256-272).
- The dispatcher resolves tools through `src/farmbench/runner/dispatcher.ts#invokeToolCore:881,937` (`findTool(name)`); availability filtering is in `#availableToolsForSession:482-497`.
- Seed-1 probe (`delta-reconcile.ts`): `invokeTool(session, 'get_observation', {})` returned `ok: true` with 30 top-level observation keys at day 1 morning. Full-season probe: 1460 phases advanced and observations succeeded at ticks 0, 365 and 730.
- `cachedObservation` is genuinely live: `src/farmbench/engine/observe.ts#cachedObservation:89-108` is called from `src/farmbench/providers/prompt.ts#buildDayPrompt:216-233`, so prompt construction reuses one view per state identity.

## What is broken or missing for an AI agent

- **No delta on the tool surface.** `getObservationHasDeltaFields: []` in the `seam-defects.ts` probe: neither `get_observation` output nor any registered tool contains `noticeCountDelta`, `workOrderCountDelta`, `financeDelta`, or `changes`. A registry scan for tool names containing `delta` returned none.
- **`observationDelta` is published but dead in production.** `src/farmbench/engine/observe.ts#observationDelta:1383-1458` is exported by `src/farmbench/public/engine-core.ts:107`, re-exported by `src/farmbench/public/engine.ts:655`, and pinned in `src/farmbench/api-manifest.json:675`; the only in-tree calls are `tests/unit/tools/leakage.test.ts:222,239`. No `src/` or `scripts/` caller exists.
- **No delta documentation.** `grep` over non-test `lat.md/*.md` finds no mention of `observationDelta`, `ObservationDelta`, or the three delta fields, so an agent reading the published design cannot discover the contract.
- Reflection caveat: `dispatcher.ts#availableToolsForSession:494` explicitly excludes `get_observation` in reflection, so a delta-sampling agent gets `PHASE_NOT_ALLOWED` there (season-attempts probe, ticks 1095/1459).

## Fix

1. Add a read-only `get_observation_delta` tool to `observeToolEntries`, or an optional `sinceTick`/`previous` argument to `get_observation`, that holds the prior observation on the `ToolSession` and returns `observationDelta(previous, current)`.
2. Alternatively, if the helper is intentionally offline-only, remove it from `public/engine-core.ts`, `public/engine.ts` and `api-manifest.json`, and document that deltas are not agent-visible.
3. Allow `get_observation` during reflection (remove the line 494 exclusion) so an agent can capture a consistent after view in every phase.
4. Document the delta contract in `lat.md/tools.md#Observations` with links to `observationDelta` and `ObservationDelta`.

## Evidence citations

`src/farmbench/tools/registry/observe.ts#observeToolEntries:247-274`; `src/farmbench/runner/dispatcher.ts#invokeToolCore:881,937`, `#availableToolsForSession:482-497`; `src/farmbench/providers/prompt.ts#buildDayPrompt:216-233`; `src/farmbench/engine/observe.ts#observationDelta:1383-1458`, `#cachedObservation:89-108`; `src/farmbench/public/engine-core.ts:107`, `src/farmbench/public/engine.ts:655`, `src/farmbench/api-manifest.json:675`; `tests/unit/tools/leakage.test.ts:222,239`; seed-1 probes `delta-reconcile.ts`, `seam-defects.ts`, `season.ts`, `season-attempts.ts`.
