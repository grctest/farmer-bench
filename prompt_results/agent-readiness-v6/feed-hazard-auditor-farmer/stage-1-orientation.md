# Stage 1 - Orientation

Goal: verify active feed lot, ration components, reserve quality, moisture,
wet-holding clock, mycotoxin index and spoilage warnings are visible before
feeding.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `manage_livestock action=inspect`, `get_herd_status`, `get_storage_status`, `get_observation` registered |
| Reachable | Pass | Read-only tools, no cash gate |
| Executed | Pass | `reserveQualityReport` called from `registry-livestock-depth.ts:229`, `foundation.ts:334`, `observe-alerts.ts:3079` |
| Effective | Partial | `preSaleStorageRiskView` is exposed via `observability.ts:340`; the active-lot `FEED_HAZARD_LOT` notice is not projected as an alert |
| Observable/recoverable | Partial | Moisture/wet-holding/mycotoxin visible; hazard-lot notice only in the notice stream |
| Settled/durable | N/A | Read-only |
| Repeatable/economical | N/A | Read-only |

## Trace

- Tool/schema: `manage_livestock action=inspect`, `get_storage_status`,
  `get_observation` (`src/farmbench/tools/livestock/registry-livestock.ts`,
  `src/farmbench/tools/registry/storage.ts`,
  `src/farmbench/engine/observe.ts`).
- Handler: `reserveQualityReport` (`livestock-reserves.ts:297`) and
  `preSaleStorageRiskView` (`drying.ts:1422`).
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state: `feedLot`, `feedQuality`, inventory `moisturePct`,
  `wetHoldingHours`, `wetHoldingLimitHours`, `storageQuality`.
- Observation/alert: storage risk view in `observability.ts:340`;
  `activeHazardCount` in `observe-views.ts:1622`.
- Ledger/NAV: none.
- Source symbols: `src/farmbench/engine/livestock-reserves.ts#reserveQualityReport`,
  `src/farmbench/engine/drying.ts#preSaleStorageRiskView`,
  `src/farmbench/engine/events.ts#activeHazardCount`.
- Evidence class: source-verified.

## Notes

- `activeHazardCount` counts live catalog event hazards
  (`events.ts:1395`), not feed-lot hazards, so it does not substitute for a
  `FEED_HAZARD_LOT` alert projection.
