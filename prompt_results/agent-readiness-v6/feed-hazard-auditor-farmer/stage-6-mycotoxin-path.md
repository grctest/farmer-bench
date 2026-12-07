# Stage 6 - Mycotoxin path

Goal: trace `get_storage_status` and `manage_storage` through wet holding,
silo heating, spoilage, sample-grade suspicion, stored-quality aging, feed use
and sale-side quality.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `get_storage_status`, `manage_storage` actions `dry`/`aerate` |
| Reachable | Pass | Requires a stored lot |
| Executed | Pass | `advanceWetHoldingClocks` called in `market-system.ts:415`; `siloHeatingRisk` at `:553` and `infrastructure-assets.ts:2804` |
| Effective | Pass | `mycotoxinRiskIndex` feeds bin entry, storage views and sale pricing (`bin-entry.ts:162`, `observe-views-slices.ts:318`, `markets-tool-sell-spot.ts:573`) |
| Observable/recoverable | Pass | `preSaleStorageRiskView` exposed via `observability.ts:340`; `manage_storage dry|aerate` mitigates |
| Settled/durable | Pass | `wetHoldingHours`, moisture, storage quality persist |
| Repeatable/economical | Partial | Mitigation costs are real; no probe |

## Trace

- `mycotoxinRiskIndex` (`drying.ts:918`) is a bounded 0-100 warm-wet risk.
- `advanceWetHoldingClocks` (`storage-logistics.ts:788`) increments
  `wetHoldingHours` and posts a notice when the limit is crossed
  (`:815-831`).
- `siloHeatingRisk` (`:1018`) is consumed by `market-system.ts:553` and
  `infrastructure-assets.ts:2804`.
- `failedStorageSpoilageFactor` (`infrastructure-assets.ts:1172`) scales
  spoilage by failed storage assets.
- Sale-side uses the same persisted lot truth (`markets-tool-sell-spot.ts:573`).
- Evidence class: source-verified.

## Notes

- The mycotoxin path is driven by weather/storage state (moisture,
  temperature, hours, storability), not a caller label; the caller `moldRisk`
  is only advisory and is maxed with the assay (stage 2).
