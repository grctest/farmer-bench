# Stage 7 - Observation and alerts

`get_value_added_status`, `buildObservation` and the value-added alerts disclose lines, batches, spoilage and the next enabling tool.

## Evidence matrix

| Gate | Tool/action | Symbol | Evidence | Result |
|---|---|---|---|---|
| Observable | `get_value_added_status` | finished lots + price + enabling tool | `src/farmbench/tools/registry/value-added-processing.ts:151-208` | Pass |
| Observable | observation | `valueAddedObservation` | `src/farmbench/engine/observe-alerts.ts:2028-2038` | Pass |
| Observable | spoilage alert | `valueAddedAlerts` | `observe-alerts.ts:1965-1999` | Pass |
| Observable | pending alert | `VALUE_ADDED_PENDING_EXPIRY_DAYS = 7` | `observe-alerts.ts:1961-1984` | Pass |

## Trace

- Status returns `lines`, `batches`, `profiles`, and each `VAL-LOT-*` lot with `salePriceCentsPerKg`, `expectedRevenueCents`, and `enablingTool: dispose_expired_finished_good` when spoiled (`tools/registry/value-added-processing.ts:161-207`).
- Spoiled batches raise `value_added:spoilage`; batches near expiry raise a pending alert within 7 days (`observe-alerts.ts:1965-1999`).
- The status payload for a healthy lot does not itself name `process_value_added_batch` or a sale as the next tool; the enabling tool is implied by the batch list rather than emitted per lot.

## Verdict

Fully functional with a minor observation nit: the next enabling tool is explicit only for spoiled lots.
