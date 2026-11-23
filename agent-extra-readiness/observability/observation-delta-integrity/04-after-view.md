# Stage 4 — After view

## Question

Does the after observation come from the same day/phase so that `observationDelta` selects delta mode rather than returning a full view, and does the agent actually receive that delta?

## Intended contract (docs)

`lat.md/simulation.md#Phase clock` defines morning/afternoon/evening/night; `lat.md/runner-internals.md#Observation and result caching` says prompt observations are cached by state identity and options. The audit lens requires the after view to be sampled from the same day/phase and delta mode to be selected.

## What works

- `delta-reconcile.ts`: `sameDayPhase:true` — both observations were day 1, phase morning; the after view shows `noticeCount:1`, `workOrderCount:1`, `finance:{cashCents:9999970, debtCents:0, operatingLineCents:5000000, navCents:21165970}`.
- `observationDelta(before, after)` correctly selected delta mode: result had `fromTick:0`, `toTick:0`, `noticeCountDelta:1`, `workOrderCountDelta:1`, `financeDelta:{cashCents:-30,navCents:-30}`, and a `changes` set. It did **not** return a full `Observation`.
- Delta selection is implemented in `src/farmbench/engine/observe.ts#observationDelta:1387-1393`: a full `current` view is returned only when `previous === null` or `yearIndex`/`day` differ.

## What is broken or missing for an AI agent

- **Delta mode is offline-only.** `after.isFullView:true` and `getObservationHasDeltaFields:[]` — the dispatcher returned the full `Observation` (plus `rumours`), never a delta. No live caller invokes `observationDelta` (F1). The agent therefore cannot benefit from a compact same-day change view.
- **Delta selection ignores phase and tick.** The guard at lines 1387-1393 compares only `yearIndex`/`day`, so an evening→night transition on the same day is treated as a delta even though phase-specific fields (e.g. `rounds`, `opportunities`) are not represented in the delta contract (`ObservationDelta` has no field for them). `fromTick`/`toTick` are metadata only; in the probe both were `0` because no clock tick separated the two calls.
- **No discriminant.** Neither the full view nor the delta carries a `kind` tag; a consumer must duck-type on `changes`/`financeDelta` to decide which shape it received.

## Fix

1. Add a delta-producing tool/session path (F1) and include a `kind:'observation'|'delta'` discriminant on both shapes.
2. If deltas are delivered across phase boundaries, extend the full-view guard to include `phase` (and document tick semantics), or add explicit `beforePhase`/`afterPhase` fields.
3. Add a unit test that an evening→night same-day pair either returns a full view or a delta that carries all phase-varying fields.

## Evidence citations

`src/farmbench/engine/observe.ts#observationDelta:1383-1458`, `#ObservationDelta:638-663`, `#buildObservation:1208-1252`; `src/farmbench/tools/registry/observe.ts#observeToolEntries:247-274`; `lat.md/simulation.md#Phase clock`, `lat.md/runner-internals.md#Observation and result caching`; seed-1 probes `delta-reconcile.ts` (`sameDayPhase`, `deltaModeSelected`, `after.isFullView`), `seam-defects.ts` (`D`).
