# Stage 7 - Observation and alerts

Alerts disclose spoilage and pending expiry with age and days-to-expiry; the status tool does not compute remaining capacity, age or a next tool for healthy finished lots.

## Evidence matrix

| Gate | Evidence | Source symbol (file:line) | Class |
|---|---|---|---|
| Status tool | read-only `*`, returns lines/batches/profiles | `tools/registry/value-added-processing.ts:151-207` | source-verified |
| Price/revenue | per finished lot | `tools/registry/value-added-processing.ts:168-183` | source-verified |
| Spoiled next tool | `dispose_expired_finished_good` | `tools/registry/value-added-processing.ts:184-189` | source-verified |
| Remaining capacity | **absent** | `tools/registry/value-added-processing.ts:161-206` | source-verified |
| Age / days-to-expiry | **absent** from status (only raw fields) | `tools/registry/value-added-processing.ts:164-166` | source-verified |
| Observation summary | counts only | `observe-alerts.ts:2028-2040`; `observe.ts:3501-3504` | source-verified |
| Spoilage alert | enabling `get_value_added_status` | `observe-alerts.ts:1987-2005` | source-verified |
| Pending-expiry alert | enabling `sell_direct`, age + days | `observe-alerts.ts:1961-2025` | source-verified |
| Deadline bug | `producedDay + shelfLifeDays` ignores year rollover | `observe-alerts.ts:2016` | source-verified |

## Stage verdict

Partially functional.
