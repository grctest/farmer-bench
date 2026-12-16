# Stage 1 — Orientation

Verdict: **fully functional**
Evidence: source-verified.

## Question
Are condition, history, trend, reserve days, quality, freeze state and next actions discoverable?

## Trace

| Element | Value |
|---|---|
| Public tools | `track_condition` (`src/farmbench/tools/registry/animal-care.ts:902`), `get_herd_status` (`src/farmbench/tools/registry/foundation.ts#herdStatus`, line 282), `get_observation` |
| Registration | `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries`; `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` |
| Handler | `track_condition` invoke → herd condition-history seam; `herdStatus` → `reserveQualityReport`, `bcsTrend`, `colostrumStatus`, `mineralStatus`, `replacementTargetForHerd`, `standstillStatus`, `disposalCompoundingPreview`, `herdRationStatus`, sale eligibility |
| Engine reads | `src/farmbench/engine/livestock-reserves.ts#reserveQualityReport` (feed/water quality, frozen fraction, usable reserves, days remaining, alerts); `src/farmbench/engine/livestock-depth.ts#bcsTrend`; `src/farmbench/engine/livestock-reserves.ts#conditionScoreFromHealth` fallback |
| Persisted state | `herd.conditionScoreHistory` (bounded), `herd.feedReserveKg`/`feedReserveValueCents`/`waterReserveL`, `herd.waterQuality` |
| Observation/alert | `reserves.alerts` (`low feed quality`, `water frozen`, `feed under one day`, `water under one day`); observation alerts from `reserveAlerts` |
| Ledger/NAV | read-only |
| Invariant | `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` |
| Evidence class | source-verified |

## Gates
Exposed pass (one entry each); Reachable pass; Executed pass; Effective pass; Observable pass at the reserve-days level; Settled n/a; Repeatable pass.

## Note
`bcsTrend` fits a least-squares slope with a ±0.05 dead band and reports `steady` with fewer than two entries; history is appended nightly only for tracked herds and retains 14 entries (`nextBcsHistory`).
