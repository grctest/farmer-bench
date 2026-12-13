# Stage 6 - Pricing and reputation

Verdict: **Fully functional** for pricing (standing neutrality is UN-04).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| 5,000c debited once on a valid request | one `postLedgerEntry` per accepted request | source-verified: `src/farmbench/engine/consultation.ts:452-475` |
| Exact catalog fee | non-vet specialists must equal `SPECIALISTS[id].costCents` | source-verified: `src/farmbench/engine/state/invariants-extra.ts:1458-1475` |
| Accuracy/bias shape the advice | confidence = `(0.80 * briefQuality - 0.06 + noise)`, clamped | source-verified: `consultation.ts:555-565` |
| Conflict posture honest | `conflict: false` | source-verified: `consultation.ts:77-84` |
| Fee not caller-adjustable | no fee/accuracy arg | source-verified: `src/farmbench/tools/registry/consultation.ts:50-140` |
| Cancellation does not mint cash | union_rep IS refundable: `professional_fees` credit / cash debit | source-verified: `consultation.ts:1424-1458` |
| No phantom debit | one post at booking; the refund is once and removes the record | source-verified: `consultation.ts:452-475,1424-1500` |
| Reputation effect | none: no `COUNTERPARTY.unionRep` key | source-verified: `src/farmbench/engine/reputation.ts:18-41` (UN-04) |
