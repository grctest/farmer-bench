# Stage 4 — Id-sort semantics

## Question

Is the truncated slice sorted by id so the agent's view is stable across phases?

## Intended contract (docs)

`lat.md/design-decisions.md#Hash order` says anything reaching a hash has a fixed explicit order and that `buildObservation` sorts by code units via `compareCodeUnits`, not locale. `lat.md/runner-internals.md#Observation and result caching` says prompt observations are cached by state identity and options. `src/farmbench/engine/observe.ts#byId:2194-2196` implements the code-unit ordering.

## What works

- The slice is built as `state.notices.slice(-100).map(…).sort(byId)` (`src/farmbench/engine/observe.ts:1006-1021`): recency is chosen by insertion position, then the chosen records are deterministically ordered by id.
- `--seed 1` probe (`noticecap.ts` stage4): `idsSortedById:true`; `stableAcrossRebuild:true` (two independent `buildObservation` calls on the same state produce identical id order); first ids `NOTICE-AUTO-0-329-0…`, last ids `NOTICE-WELLBEING-0-363…365`. The `cachedObservation` identity cache (`observe.ts#cachedObservation:89-108`) reinforces stability for repeated reads of one state.
- `compareCodeUnits` (`src/farmbench/core/canonical.ts`) is locale-independent, so the order is stable across processes/ICU configurations.

## What is broken or missing for an AI agent

- **Id-sort is stable but not chronological.** Probe: `daysInVisibleAreMonotonic:false` — within one id family the days ascend, but across families the days jump backward (e.g. `NOTICE-COLD-STRESS-*` days 310 follow `NOTICE-CHAIN-*` closing notices, then `NOTICE-WELLBEING-*`). The agent cannot infer recency from list position, only from each notice's `day`/`date` fields.
- String ordering of day-suffixed ids is lexicographic, so `NOTICE-X-10` sorts before `NOTICE-X-2`; even within a family the list order is not numeric-day order. The probe's prompt sample began `NOTICE-WELLBEING-0-341…`, which happens to be 3-digit-aligned, but mixed-width ids are common (`NOTICE-TAX-0-90` vs `NOTICE-TAX-0-180`).
- The provider prompt's second trim (`slice(-25)` at `providers/prompt.ts:318`) therefore selects the last 25 **by id**, not the newest 25 by time — the view is stable but discards the most recent time window preferentially.

## Fix

1. Keep id-sort as a stable tie-breaker but make the primary presentation key `(yearIndex, day, phase)` so list position reflects recency; retain `byId` only to break ties deterministically.
2. Apply the same `(time, id)` ordering before the prompt's 25-item trim so "last 25" means "newest 25".
3. Document in `lat.md/tools.md#Observations` that visible notices are id-ordered, not time-ordered, so agents rely on `day`/`date`.

## Evidence citations

`src/farmbench/engine/observe.ts#byId:2194-2196`, `#NoticeObservation:308-320`, `#cachedObservation:89-108`, `#buildObservation:1006-1021`; `src/farmbench/core/canonical.ts#compareCodeUnits`; `src/farmbench/providers/prompt.ts:312-319`; probes `noticecap.out.json#stage4`, `prompt-trim.out`, `delayed.out`.
