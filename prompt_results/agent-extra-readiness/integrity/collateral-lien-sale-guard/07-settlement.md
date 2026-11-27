# Stage 7 — Settlement

Any waiver fee or rate step-up must be posted to the ledger and change cash/pricing through real settlement, not a notice-only record.

## Intent (docs)

`lat.md/finance.md#Ledger` requires every money movement to be a balanced posting; `lat.md/finance-night.md#Lending and covenants` sequences interest after covenant evaluation.

## Source-verified chain

- `src/farmbench/engine/ledger.ts#postLedgerEntry:141-200` refuses closed ledgers, calls `validateEntries:398-417` (≥2 entries, known accounts, positive safe-integer amounts, no duplicate accounts), and throws unless debits equal credits (`:164-168`). It appends a sequential `POST-nnnnnn` row and updates per-account totals.
- Fee leg: `lender.ts:828-851` posts `professional_fees` debit / `cash` credit, then re-derives `finance.cashCents` from the `cash` account balance. A credit to an asset reduces spendable cash (`ledger.ts#accountBalanceCents:203-220`), so this is a real debit of 25,000 cents per breach.
- Step-up leg: `lender.ts:859-864` persists `lender_spread_step_up_pts`; `lending-night.ts#interestAccrualNight:72-85` adds it to `lineRateBps`; `engine/finance.ts#accrueInterest` posts `interest`/`accrued_interest` and increases debt. It never directly debits `cashCents` — a debt-free farm pays no extra interest (F5).
- `CHART_OF_ACCOUNTS` (`ledger.ts:59-114`) has `professional_fees` but no `lender_fees` account, so the waiver lands in a generic expense bucket (F6).

## Verdict

**Functional for the fee; debt-side only for the step-up.** No notice-only money movement exists on this path. The agent-visible settlement delta is the one-time 25,000-cent-per-breach fee (plus any interest actually accrued on an outstanding line).
