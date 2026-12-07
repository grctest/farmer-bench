# Stage 7 - Observation and alerts

`get_value_added_status`, `buildObservation` and the alert pass disclose lines, batches, spoilage and expiry, but the status tool does not compute remaining daily capacity, age/days-to-expiry, or a next enabling tool for healthy finished lots.

## Evidence matrix

| Gate | Evidence | Source symbol (file:line) | Class |
|---|---|---|---|
| Status tool exposed | `get_value_added_status`, read-only, phase `*` | `registry/value-added-processing.ts:151-207` | source-verified |
| Status discloses lines/batches/profiles | returns the raw arrays and `PROCESSING_LINES` | `registry/value-added-processing.ts:164-167` | source-verified |
| Status discloses finished-lot price/revenue | per lot `salePriceCentsPerKg`, `expectedRevenueCents` | `registry/value-added-processing.ts:168-183` | source-verified |
| Status discloses spoilage next tool | only when `batch.spoiled`; `enablingTool: dispose_expired_finished_good` | `registry/value-added-processing.ts:184-189` | source-verified |
| Status discloses remaining capacity | **absent** - only static `profiles.capacityKgPerDay`, no remaining-today | `registry/value-added-processing.ts:161-206` | source-verified |
| Status discloses age/days-to-expiry | **absent** - only raw `producedDay`/`shelfLifeDays` in `batches` | `registry/value-added-processing.ts:164-166` | source-verified |
| Status next tool for healthy lot | **absent** - no `enablingTool` unless spoiled or flower | `registry/value-added-processing.ts:184-202` | source-verified |
| Observation includes value-added summary | `valueAddedObservation`: line/batch/spoiled counts | `observe.ts:3501-3504`; `observe-alerts.ts:2028-2040` | source-verified |
| Spoilage alert | `value_added:spoilage`, enabling `get_value_added_status` | `observe-alerts.ts:1987-2005` | source-verified |
| Pending-expiry alert | within 7 days, enabling `sell_direct`, with age and days-to-expiry | `observe-alerts.ts:1961-2025` | source-verified |
| Lineage observation | source→output lot rows | `observe.ts:2621-2648` | source-verified |

## Trace

- Observation: `buildObservation` includes `valueAddedObservation` and `lineage` (`observe.ts:3501-3504`, `:2622-2648`).
- Alerts: `valueAddedAlerts` derives spoilage and pending-expiry purely from persisted batch fields (`observe-alerts.ts:1965-2026`).
- Deadline bug: `deadlineDay: producedDay + shelfLifeDays` (`observe-alerts.ts:2016`) ignores year rollover, while `daysToExpiry` (`:1969-1974`) is ordinal-correct. A lot produced late in a year reports a deadline beyond day 365. See F-CHEESE-04 (Low).

## Stage verdict

Partially functional: alerts are good; the status tool is thin.
