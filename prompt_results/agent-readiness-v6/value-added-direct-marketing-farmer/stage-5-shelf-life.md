# Stage 5 - Shelf life

Goal: `advanceProcessingNight` through the shared owner-only Night pass, dated shelf life, one-time expiry haircut, storage conditions and status; spoiled goods stay observable and cannot bypass sale gates or be haircut twice.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_value_added_status`; disposal via `dispose_expired_finished_good` | committed-artifact |
| Reachable | pass | Night pass runs on owner-only farms through the shared helper | committed-artifact |
| Executed | pass | `advanceProcessingNight` (1196) applies one shelf-life haircut to expired lots | source-verified (symbol) |
| Effective | pass | expired lot is blocked at every outlet by `finishedGoodSaleGate` returning `EXPIRED_PRODUCT` (line 625-639) | source-verified |
| Observable / recoverable | pass | one id-keyed expiry notice per settled batch, cure-deadline notice, disposal frees capacity | committed-artifact |
| Settled / durable | pass | write-down is cash-neutral `losses`/`inventory`; disposal posts `LOT_DISPOSAL_COST_CENTS` | committed-artifact |

## Trace

- Tool: `get_value_added_status`, `dispose_expired_finished_good`.
- Owner symbols: `src/farmbench/engine/value-added-processing.ts#advanceProcessingNight` (1196), `#finishedGoodSaleGate` (625), `#disposeExpiredFinishedGood`, `#recordNightNotice`.
- Invariants: `assertValueAddedState`.

## Findings

None.
