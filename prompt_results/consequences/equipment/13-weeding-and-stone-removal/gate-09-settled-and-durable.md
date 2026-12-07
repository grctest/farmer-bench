# Gate 9 — Settled and durable

**Verdict: Pass (source-verified).**

| Field | Evidence |
|---|---|
| Public tool / action | Weed treatment, machine repair, harvest, sale |
| Handler | `postLedgerEntry` via `settleAgronomyCharges` (`agronomy-charges.ts:64-87` weed charges) and repair |
| Engine mutation | balanced debit/credit; cash from ledger |
| Scheduler / Night caller | Night agronomy; repair tool |
| Persisted state | ledger + field scalars |
| Observation | `totalChargeCents` |
| Recovery action | n/a |
| Buyer / disposal gate | n/a |
| Ledger / NAV | crop_protection/repairs debit, cash credit |
| Exact source symbol | `settleAgronomyCharges` |
| Evidence class | source-verified |

Weed control charges are settled once at Night from completed orders; harvest stone repair posts once per strike.
