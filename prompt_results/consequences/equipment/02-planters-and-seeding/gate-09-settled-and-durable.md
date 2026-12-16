# Gate 9 - Settled and durable

| Trace field | Evidence |
|---|---|
| Public tool/action | planting, repair, sale |
| Engine | `ledger.ts#postLedgerEntry` (balanced, monotonic `POST-` ids); `hasLedgerOnceKey` guards repair/fire/spill; seed expense posted once at first bind by `scheduler/index.ts#runScheduler`. |
| Persisted state | ledger + cash reconciled; lot/inventory removal single-shot. |
| Observation | cash re-derived from the ledger. |
| Recovery | idempotent repair key. |
| Buyer/disposal gate | lien release guard on sale. |
| Ledger/NAV | `computeNav` reads the same state. |
| Exact source symbol | `ledger.ts#postLedgerEntry`; `crop-haul.ts#haulReceiptLotId` (deterministic receipt id pattern). |
| Evidence class | source-verified |

**Verdict: PASS.** Duplicate completion hooks are guarded by deterministic ids
and once keys.
