# Stage 7 - Observation and alerts

`get_postharvest_status`, `postharvestAlerts` and `valueAddedObservation` disclose capacity, processed kg and spoilage.

## Evidence matrix

| Gate | Symbol | Evidence | Result |
|---|---|---|---|
| Status | `get_postharvest_status` | `src/farmbench/tools/registry/crop-animal-expansion.ts:136-196` | Pass |
| Alerts | `postharvestAlerts` | `src/farmbench/engine/observe-alerts.ts:2049-2092` | Pass |
| Enabling tool | `dispose_expired_finished_good`/`sell_direct` | `observe-alerts.ts:2080-2089` | Pass |

## Trace

- Status reports lines, processed kg, profiles and remaining capacity per line (`crop-animal-expansion.ts:142-180`).
- Alerts raise capacity pressure and graded-lot shelf-life alerts with the next enabling tool (`observe-alerts.ts:2049-2092`).

## Findings

- **[INVALIDATED] PH-D (Low):** the status payload now includes `gradedLots` with `gradeAgeDays`, `shelfLifeDays`, `spoiled` and `enablingTool` (`crop-animal-expansion.ts:168-193`), so a caller polling only the status tool does see age and shelf life. What remains is that the grade label and remaining days are not printed.

## Verdict

Fully functional; PH-D was invalidated by the status payload extension.
