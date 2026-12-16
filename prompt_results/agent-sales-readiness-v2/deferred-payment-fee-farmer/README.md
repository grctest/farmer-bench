# 72 - The deferred-payment-fee farmer

Audit of the deferred-payment lens: the published storage-fee schedule charged once from state, unwaivable by the caller, landing in cash beside any buyer-default haircut.

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**. No dispatcher probe was executed; claims are source-verified with `--seed 1` as the probe convention.

## Verdict

Partially works. The deferred-payment receivable is real: it is booked on the contract, collected at the due day with one posting, and a buyer-default marker applies a 50% haircut with standing loss and blacklisting. But `deferredPayStorageFeeCents` has zero callers - the published storage-fee schedule is never charged - and `buyerDefaultKey` has no production writer, so the default haircut cannot occur in normal play.

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works |
| 2 Fee authority | [stage-2-fee-authority.md](stage-2-fee-authority.md) | dead/missing |
| 3 Receivable recognition | [stage-3-receivable-recognition.md](stage-3-receivable-recognition.md) | works (gross of fee) |
| 4 Default | [stage-4-default.md](stage-4-default.md) | advisory-only (unreachable marker) |
| 5 Collection | [stage-5-collection.md](stage-5-collection.md) | works |

Findings: [findings-and-fixes.md](findings-and-fixes.md)
