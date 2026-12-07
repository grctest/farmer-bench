# Stage 9 - Observation and enabling tool

Status tools report line capacity, batches and shelf life; downstream florist outlets detect a persisted grade rather than accepting raw bunches.

## Evidence matrix

| Gate | Symbol | Evidence | Result |
|---|---|---|---|
| Postharvest status | `get_postharvest_status` | `src/farmbench/tools/registry/crop-animal-expansion.ts:136-180` | Pass |
| Value-added status | `get_value_added_status` | `tools/registry/value-added-processing.ts:151-208` | Pass |
| Observation | `buildObservation` value-added/postharvest | `src/farmbench/engine/observe-alerts.ts:2028-2092` | Pass |
| Sale detects grade | `persistedFlowerSaleGrade` | `market-channels.ts:184` | Pass |

## Trace

- Status exposes lines, profiles, capacity and finished lots with price (`crop-animal-expansion.ts:142-180`; `value-added-processing.ts:161-207`).
- Florist outlets read `persistedFlowerSaleGrade` and `effectiveSaleGrade`, so a raw ungraded bunch is not treated as a premium grade (`flower-enterprise.ts:309-325`).

## Findings

- **FG-E (Low):** the grading line's status surfaces capacity but not the per-grade counts or cool/pack state, because those stages do not exist.

## Verdict

Fully functional for what exists; observation cannot report absent stages.
