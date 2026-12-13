# Stage 1 - Identity and acquisition

**Stage question:** Is a water right dated state with id `WR-<fieldId>` and a companion `WELL-<fieldId>`, and does `get_water_status` expose its limit, acres, expiry and remaining volume from persisted state?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Partial (expiry/acres hidden - WRA-01) | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Right state carries id, source, acres, annual limit, used ML, priority and expiry | `src/farmbench/engine/state/water-state.ts#WaterAllocationState`; `water-rights.ts#acquireWaterRight` (245-253) | source-verified | confirmed |
| Well state carries capacity, efficiency, energy and condition | `state/water-state.ts#WellCapacityState`; `#acquireWaterRight` (254-261) | source-verified | confirmed |
| Ids are `WR-<fieldId>` and `WELL-<fieldId>` | `water-rights.ts#permitId` (101-103), `#wellId` (106-108) | source-verified | confirmed |
| Expiry = year + max(1, years), capped by `MAX_WATER_RIGHT_YEARS = 10` | `#acquireWaterRight` (252); `src/farmbench/tools/registry/water.ts#MAX_WATER_RIGHT_YEARS` (48, 345-357) | source-verified | confirmed |
| An expired right blocks irrigation with an expiry-aware code | `water-rights.ts#ensureFieldWater` (202-207); `#applyIrrigateCompletion` (1715-1741) | source-verified | confirmed |
| `get_water_status` rights projection exposes only `rightId` and `remainingLitres` | `src/farmbench/tools/registry/water.ts` (224-230) | source-verified | **WRA-01** |
| `fieldWaterBudgetView` exposes limit and remaining but not acres or expiry | `water-rights.ts#fieldWaterBudgetView` (2118-2188) | source-verified | **WRA-01** |
| The purchase response omits the expiry year it just recorded | `registry/water.ts` (477-511) | source-verified | **WRA-01** |
| No observation alert fires before a right expires | `src/farmbench/engine/observe-alerts.ts` (no water-right expiry entry; 705-725 covers leases) | source-verified | **WRA-01** |

## Trace

`buy_water_right` → `acquireWaterRight` → `WR-F-00x` + `WELL-F-00x` persisted with expiry → `get_water_status` shows remaining litres only → irrigation on/after expiry fails with a notice naming `buy_water_right`.

## Gaps

- **WRA-01:** the expiry and acres are persisted but not observable before the failure.
