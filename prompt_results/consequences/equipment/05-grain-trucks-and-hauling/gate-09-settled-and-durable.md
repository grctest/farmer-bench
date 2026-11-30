# Gate 09 — settled-and-durable

Settled and durable — inventory removal, cash, receivables, liabilities and NAV post once and survive snapshots, replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Dual completion hooks + reflection + replay-safe settlement | `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder` completion path |
| Registration/availability predicate | Deterministic `L-<order.id>-ELEV` + handling-fee guards block duplicate lot/ticket/fee | deterministic receipt + fee guard |
| Handler | Lot transfer, fees, cash/receivables/liabilities in one settlement unit | settlement handler |
| Engine mutation | Source-lot decrement, received-lot creation, fee posting | settlement mutations |
| Scheduler/Night caller | Dual scheduler hooks + reflection converge idempotently | hook convergence |
| Persisted state | Ledger + lots + tickets + receivables survive snapshots/replay/rollover | durable state |
| Observation/alert | Receipt/ticket observations reference deterministic ids | settlement trace |
| Recovery action | No double recovery postings on retry | idempotent recovery |
| Buyer/disposal gate | Sold lots removed exactly once from inventory | once-only removal |
| Ledger/NAV settlement | `postLedgerEntry` + `computeNav`/`scoreFarmRun` durable | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Partially functional

Evidence class: source-verified
