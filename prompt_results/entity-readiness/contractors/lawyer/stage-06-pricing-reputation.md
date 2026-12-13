# Stage 6 - Pricing and reputation

Verdict: **Fully functional** for pricing; standing neutrality is LAW-06.

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| 30,000c debited once on a valid request | one `postLedgerEntry` per accepted request | source-verified: `src/farmbench/engine/consultation.ts:452-475` |
| Exact catalog fee | non-vet specialists must equal `SPECIALISTS[id].costCents` | source-verified: `src/farmbench/engine/state/invariants-extra.ts:1458-1475` |
| Accuracy/bias shape the advice | confidence = `(0.84 * briefQuality - 0.03 + noise)`, clamped | source-verified: `consultation.ts:555-565` |
| No-conflict flag honest | `conflict: false`; the lawyer does not sell the contract | source-verified: `consultation.ts:69-76` |
| Fee not caller-adjustable | no fee/accuracy arg | source-verified: `src/farmbench/tools/registry/consultation.ts:50-140` |
| Cancellation does not mint cash | the lawyer is non-refundable; cancel posts a forfeiture, not a refund | source-verified: `consultation.ts:1424-1458` |
| No phantom debit | the fee is posted once, at booking | source-verified: `consultation.ts:452-475` |
| Reputation effect | none: no `COUNTERPARTY.lawyer` key | source-verified: `src/farmbench/engine/reputation.ts:18-41` (LAW-06) |
