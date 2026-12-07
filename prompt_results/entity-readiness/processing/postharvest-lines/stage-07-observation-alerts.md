# Stage 7 - Observation and alerts

`get_postharvest_status`, `postharvestAlerts` and `valueAddedObservation` disclose capacity, processed kg and spoilage.

## Evidence matrix

| Gate | Symbol | Evidence | Result |
|---|---|---|---|
| Status | `get_postharvest_status` | `src/farmbench/tools/registry/crop-animal-expansion.ts:136-180` | Pass |
| Alerts | `postharvestAlerts` | `src/farmbench/engine/observe-alerts.ts:2049-2092` | Pass |
| Enabling tool | `dispose_expired_finished_good`/`sell_direct` | `observe-alerts.ts:2080-2089` | Pass |

## Trace

- Status reports lines, processed kg, profiles and remaining capacity per line (`crop-animal-expansion.ts:142-180`).
- Alerts raise capacity pressure and graded-lot shelf-life alerts with the next enabling tool (`observe-alerts.ts:2049-2092`).

## Findings

- **PH-D (Low):** aged graded lots and their shelf life are surfaced through alerts, not the `get_postharvest_status` payload, so a caller polling only the status tool does not see age.

## Verdict

Fully functional with a minor observation split.
