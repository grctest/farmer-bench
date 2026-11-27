# Stage 1 — Orientation

## Stage verdict: Partially functional

`get_herd_status`, `get_observation` and `track_condition` expose condition, trend, reserve cover, frozen water and care-due reasons, but the feed alert names an unregistered enabling tool.

## Scope

Verify that condition, history, trend, reserve days, quality, freeze state and next actions are discoverable through public reads and `track_condition mode=start|stop`.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `get_herd_status` foundation `*` (foundation.ts:99), `track_condition` animal-care `*` (animal-care.ts:567), `get_observation` observe group | source-verified |
| Provider schema/fallback/aliases | `herdId`/`herd_id`, `mode`, `detail`, `limit`/`offset` in fallback keys | source-verified |
| Dispatcher validation | read-only `get_` allowed at night; `track_condition` is a state-setting tool | source-verified |
| Handler | `herdStatus` publishes `waterReserveL`, `reserves` from `reserveQualityReport`, `bcsTrend`, weather-derived `frozenFraction` and care reasons (foundation.ts:185-274); `track_condition` seeds history (animal-care.ts:544,614) | source-verified |
| Engine mutation | `track_condition` writes `conditionScoreHistory` | source-verified |
| Scheduler/Night caller | BCS/trend history updated in `advanceHerdForTick` via `herdSufficiency` (livestock-tick-helpers.ts:277-278) | source-verified |
| Persisted state/invariants | `herd.conditionScoreHistory`, reserves, checked by `assertLivestock` (invariants-livestock.ts:262) | source-verified |
| Observation | `domainObservationAlerts` spreads `reserveAlerts` (observe-alerts.ts:1210, observe.ts:1392) | source-verified |
| Ledger/NAV/scoring | `NOMINAL_FEED_VALUE_CENTS_PER_KG` values starter feed in livestock sales | source-verified |

## Positive path

An agent reads a herd's BCS, falling trend, feed/water cover days, frozen fraction and care reasons; `track_condition` starts history before a freeze.

## Negative/guard path

Missing history yields neutral trend; a herd with no reserve triggers a high-severity `reserve:feed` alert naming `feed_livestock` (see BC-01).

## Findings

- **BC-01 (High, detailed at stage 6):** the feed alert's enabling tool is not registered. Fix at `src/farmbench/engine/livestock-reserves.ts#reserveAlerts`.

Source label: source-verified throughout. No runtime probe was run.
