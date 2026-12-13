# Stage 10 - Settlement, ledger and NAV

Verdict: **Fully functional**.

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| 20,000c debit exactly once into `professional_fees` | one balanced `postLedgerEntry` per accepted request | source-verified: `src/farmbench/engine/consultation.ts:452-475` |
| Cash reflects it at the same tick | `finance.cashCents = accountBalanceCents(ledger, 'cash')` | source-verified: `consultation.ts:466-473` |
| NAV reflects it | `computeNav` sums cash; `scoreFarmRun` = terminal - opening | source-verified: `src/farmbench/engine/scoring.ts:800-890,1320-1377` |
| Accrual consistent | no receivable/payable is created by the consult; the fee is cash-settled | source-verified: `consultation.ts:452-475` |
| No second settlement path recharges | reply path posts nothing; cancel posts a refund only for the accountant | source-verified: `consultation.ts:527-722,1424-1458` |
| Persistence across tick/year | records are persisted state; the fee is in the ledger | source-verified: `src/farmbench/engine/state/invariants-extra.ts:1438-1520`; `lat.md/persistence.md` |

## Notes

- The reply's tax and lender markers are not cash postings; any tax consequence settles later through the Night tax path.
