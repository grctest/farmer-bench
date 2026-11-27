# Stage 6 — Recovery

## Stage verdict: Not functional

`manage_forage action=budget|status`, cover-day alerts, winter top-ups and condition rebound are live, but the primary feed-recovery alert names an enabling tool that does not exist through the public dispatcher.

## Scope

Trace reserve rebuilding, winter top-up, `manage_forage action=budget|status`, cover-day alerts and condition rebound after intervention.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `manage_forage` operations (registry-work-order-forage.ts:33), `manage_livestock` livestock `*`, `manage_water` livestock `*`; `feed_livestock` absent from registry | source-verified |
| Provider schema/fallback/aliases | `manage_forage` keys `action`,`operation`,`budget`,`targetHeadDays`,`fieldId`; `feed_livestock` has no entry | source-verified |
| Dispatcher validation | `findTool('feed_livestock')` would return undefined → `UNKNOWN_TOOL` | source-verified |
| Handler | `setForageBudget` (forage.ts:663), `forageCoverDays`/`forageAlerts` (710,722) drive budget/status; `topUpWinterReserve` (livestock-nutrition.ts:808) in tick | source-verified |
| Engine mutation | feed/water top-ups restore reserves and reduce mortality; forage budget is a record with alert thresholds | source-verified |
| Night caller | `advanceForageNight` (forage.ts:299), `topUpWinterReserve` called at livestock-tick.ts:793 | source-verified |
| Persisted state/invariants | forage budget seam, `assertForageState` (invariants-extra.ts:1047) | source-verified |
| Observation | `forageAlerts` in `observe-views.ts:1786`; `reserveAlerts`/`nutritionShareAlerts` name `feed_livestock` | source-verified |
| Ledger/NAV/scoring | feed purchases post cash; no condition rebate | source-verified |

## Positive path

An agent sets a forage budget, sees cover days, tops up feed through `manage_livestock action=feed`, and condition rebounds on the next Night pass.

## Negative/guard path

Following the `feed_livestock` hint from an alert produces `UNKNOWN_TOOL`; the correct `manage_livestock` action is not disclosed by that alert.

## Findings

- **BC-01 (High):** replace `enablingTool:'feed_livestock'` in `src/farmbench/engine/livestock-reserves.ts#reserveAlerts` and `#nutritionShareAlerts` with a registered tool/action (e.g. `manage_livestock` plus `action:'feed'`), or register a `feed_livestock` alias in `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` that routes to the existing feed handler.

Source label: source-verified throughout. No runtime probe was run.
