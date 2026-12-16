# Gate 9 - Settled and durable

| Trace field | Evidence |
|---|---|
| Public tool/action | cleanout, rinsate, inventory, spray, repair |
| Engine | `ledger.ts#postLedgerEntry`; `hasLedgerOnceKey` guards fire/spill/repair; `rinsateRecordIdFor` (machine+day) idempotency guard returns `ALREADY_CONTAINED` on replay |
| Persisted state | ledger/cash reconciled; hygiene records bounded (12 machines, 24 rinsate, 24 storage, 24 boom spills, 12 notices) |
| Observation | cash re-derived from the journal |
| Recovery | idempotent by deterministic ids |
| Buyer/disposal gate | lien release on sale |
| Ledger/NAV | `computeNav` same state |
| Exact source symbol | `sprayer-hygiene.ts#rinsateRecordIdFor`; `fuel-pricing.ts#postFuelTankLeakCostOnce` |
| Evidence class | source-verified |

**Verdict: PASS.**
