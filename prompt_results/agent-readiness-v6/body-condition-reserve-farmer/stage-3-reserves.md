# Stage 3 — Reserves

## Stage verdict: Partially functional

`manage_livestock action=reserves`, feed/water top-ups, quality reports, freeze fractions and nominal feed valuation are live and head-scaled, but the recovery alert names a non-existent tool.

## Scope

Trace reserve reads, feed/water top-ups, quality reports, freeze effects and nominal stored-feed valuation.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `manage_livestock` livestock `*`, `manage_water` livestock `*`, foundation herd status `*` | source-verified |
| Provider schema/fallback/aliases | `action`, `head`, `unit`, `herd_id`, `quantityKg`, `litres` admitted by `manage_livestock` fallback; `reserves` action in handler table | source-verified |
| Dispatcher validation | `validateToolArgs`, alias normalization, herd prerequisite via `availableToolsForState` | source-verified |
| Handler | `manageLivestock` dispatches feed/collect/water/sell through its action table (tool-plumbing.md#livestock tool tables); reserve reads in `registry-livestock-depth.ts:193` and `foundation.ts:214` | source-verified |
| Engine | `reserveQualityReport` scales need by `head` (livestock-reserves.ts:295-345), `waterFreezeFraction` (100), `conditionScoreFromHealth` (124) | source-verified |
| Night caller | `advanceHerdForTick` applies freeze and sufficiency (livestock-tick.ts:492) | source-verified |
| Persisted state/invariants | `feedReserveKg`, `waterReserveL`, `feedReserveValueCents` checked by `assertLivestock` | source-verified |
| Observation | `reserveAlerts` and `nutritionShareAlerts` in `domainObservationAlerts`, with `enablingTool:'feed_livestock'` | source-verified |
| Ledger/NAV/scoring | `NOMINAL_FEED_VALUE_CENTS_PER_KG = 30` used in livestock-sales and intercropping feed value | source-verified |

## Positive path

A feed top-up credits `feedReserveKg` and book value; a heated trough zeroes `frozenFraction`; `reserves` reports cover days at the correct head scale.

## Negative/guard path

A sub-zero day without heat produces a frozen fraction and a medium `manage_water` alert; short cover produces a feed alert (but with a bad enabling tool).

## Findings

- **BC-01 (High):** `src/farmbench/engine/livestock-reserves.ts#reserveAlerts` line 796 and `#nutritionShareAlerts` line 872 advertise `feed_livestock`, which is absent from the registry (only `manage_livestock` action=feed exists). Fix: change both `enablingTool` values to `'manage_livestock'` with an `action:'feed'` hint, or register a validated `feed_livestock` alias in `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`.

Source label: source-verified throughout. No runtime probe was run.
