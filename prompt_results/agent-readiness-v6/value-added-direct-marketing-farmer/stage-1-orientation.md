# Stage 1 - Orientation

Goal: raw/finished lots, line ids, daily capacity, shelf life, spoilage, engine-controlled finished-good prices, obligations and enabling tools.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_value_added_status`, `get_postharvest_status`, `get_observation`, `get_profit_levers`, `get_upcoming_obligations` | committed-artifact |
| Reachable | pass | reads phase `'*'` | committed-artifact |
| Executed | pass | status projects persisted lines, batches, capacity and dated life | committed-artifact |
| Effective | pass | price is engine-derived (`finishedGoodPriceCentsPerKg`), not caller-supplied | committed-artifact |
| Observable / recoverable | pass | shelf-life and cure-deadline notices mirrored onto the deadline wall (`recordNightNotice`) | committed-artifact |
| Settled / durable | n/a | read-only | - |

## Trace

- Tools: the five reads.
- Owner symbols: `src/farmbench/engine/value-added-processing.ts#finishedGoodPriceCentsPerKg`, `#PROCESSING_LINES` (56).

## Findings

None.
