# Stage 5 — Harvest and postharvest

Tools: `harvest_field`, `build_postharvest_line`, `process_harvest_lot`, `get_postharvest_status`.

## Evidence matrix
| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | postharvest tools |
| Reachable | PASS | Line capacity + source lot |
| Executed | PASS (source) | `buildPostharvestLine` (`engine/postharvest.ts:356`), `processHarvestLot` (`:433`) |
| Effective | PASS | `postharvestProduceGrade` (`postharvest.ts:106`); positive-quantity graded lots |
| Observable | PASS | `get_postharvest_status` |
| Settled/durable | PASS | Source lot consumed; graded lot minted |
| Repeatable/economical | PARTIAL | Line capital repayment unproven |

## Trace
- Tool/schema: line build; lot processing.
- Registration/availability: crop/postharvest groups.
- Handler: `buildPostharvestLine`, `processHarvestLot`.
- Engine mutation: lot consumption → `*-GRADED` lot.
- Scheduler/Night caller: daily capacity settlement.
- Persisted state/invariants: lot ids; no negative quantity.
- Observation/alert: line capacity and grade.
- Ledger/NAV: labour/energy cost; lot value.
- Evidence class: source-verified.
