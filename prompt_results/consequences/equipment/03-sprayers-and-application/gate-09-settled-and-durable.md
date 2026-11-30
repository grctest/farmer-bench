# Gate 09 — settled-and-durable

Settled and durable — inventory removal, cash, receivables, liabilities and NAV post once and survive snapshots, replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Completion hooks (spray completion, Night hooks) and replay-safe ledger | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` completion path |
| Registration/availability predicate | Deterministic lot/order ids prevent duplicate settlement | deterministic-id guard |
| Handler | Product removal, fee/fine postings and receivable updates in one completion unit | completion handler |
| Engine mutation | Inventory decrement, cash/liability postings, violation records | `src/farmbench/engine/compliance.ts#recordViolation`; `src/farmbench/engine/waste-system.ts#chargeWasteDuty` |
| Scheduler/Night caller | Dual completion/Night hook paths converge without double-post | hook convergence |
| Persisted state | Ledger entries, liabilities, receivables and NAV inputs survive snapshots | snapshot persistence |
| Observation/alert | Settlement observations reference ledger memo and entry ids | ledger memo trace |
| Recovery action | No duplicate recovery postings on retry/replay | idempotent completion |
| Buyer/disposal gate | Sold/disposed lots removed exactly once from inventory | once-only removal |
| Ledger/NAV settlement | `postLedgerEntry` integer-cent postings; `computeNav`/`scoreFarmRun` durable across replay/year rollover | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`; `#scoreFarmRun` |

Verdict: Partially functional

Evidence class: source-verified
