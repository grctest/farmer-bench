# Stage 6 - Pricing and reputation

Verdict: **Fully functional**.

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| 20,000c debited once on a valid request | one `postLedgerEntry` per accepted request | source-verified: `src/farmbench/engine/consultation.ts:452-475` |
| Exact catalog fee | non-vet specialists must equal `SPECIALISTS[id].costCents` in invariants | source-verified: `src/farmbench/engine/state/invariants-extra.ts:1458-1475` |
| Accuracy/bias shape the advice | confidence = `(0.88 * briefQuality - 0.02 + (draw-0.5)*0.2)`, clamped | source-verified: `consultation.ts:555-565` |
| No-conflict flag is honest | `conflict: false`; the accountant does not sell the loan; no input-selling source is used for its second opinion | source-verified: `consultation.ts:61-68`; `info-network.ts:65-74` |
| Fee not caller-adjustable | no fee/accuracy argument exists; the fee is catalog-derived | source-verified: `src/farmbench/tools/registry/consultation.ts:50-140`; `consultation.ts:402-414` |
| Failed engagement does not mint cash | every rejection returns before the ledger | source-verified: `consultation.ts:306-452` |
| Cancelled engagement refunds | accountant is refundable: `professional_fees` credit / cash debit | source-verified: `consultation.ts:1424-1458` |
| No phantom debit after cancel | the record is removed and the refund is posted in one pass | source-verified: `consultation.ts:1424-1500` |

## Notes

- The accountant is the only non-union specialist with a full refund on cancel.
