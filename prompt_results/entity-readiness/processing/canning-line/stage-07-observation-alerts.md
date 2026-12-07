# Stage 7 - Observation and alerts

Alerts disclose spoilage and pending expiry; the status tool lacks remaining capacity, computed age/days-to-expiry and a next tool for healthy finished lots.

## Evidence matrix

| Gate | Evidence | Source symbol (file:line) | Class |
|---|---|---|---|
| Status tool | read-only `*`, lines/batches/profiles | `tools/registry/value-added-processing.ts:151-207` | source-verified |
| Price/revenue | per finished lot | `tools/registry/value-added-processing.ts:168-183` | source-verified |
| Spoiled next tool | `dispose_expired_finished_good` | `tools/registry/value-added-processing.ts:184-189` | source-verified |
| Remaining capacity | **absent** | `tools/registry/value-added-processing.ts:161-206` | source-verified |
| Age / days-to-expiry | **absent** | `tools/registry/value-added-processing.ts:164-166` | source-verified |
| Observation summary | counts only | `observe-alerts.ts:2028-2040`; `observe.ts:3501-3504` | source-verified |
| Spoilage alert | enabling `get_value_added_status` | `observe-alerts.ts:1987-2005` | source-verified |
| Pending-expiry alert | enabling `sell_direct`, age + days | `observe-alerts.ts:1961-2025` | source-verified |
| Deadline bug | year rollover ignored | `observe-alerts.ts:2016` | source-verified |

## Note

With a 365-day shelf life, the pending-expiry alert (7-day window) is unlikely to fire within one season either, so the alert path is largely unexercised for canning.

## Stage verdict

Partially functional.
