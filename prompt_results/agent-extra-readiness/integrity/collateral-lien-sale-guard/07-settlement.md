# Stage 7 — Settlement

Waiver fee and rate step-up must post to the ledger and change cash.

## Intent (docs)

`lat.md/finance-night.md`: nightly settlement posts real cash movements and feeds NAV.

## Source-verified

- Fee settlement: `src/farmbench/engine/lender.ts:828-851` posts a balanced two-line entry and makes `finance.cashCents` equal the ledger cash balance. `src/farmbench/engine/ledger.ts#postLedgerEntry:141` is the real posting function, not a notice-only record. **[source-verified]**
- Rate step-up: `lender.ts:859-864` stores `lender_spread_step_up_pts`; `engine/finance/lending-night.ts#interestAccrualNight:72-85` adds it to `lineRateBps`; `engine/finance.ts#accrueInterest` posts interest only against positive debt. A debt-free seed-1 opening sees no cash effect from the step-up. **[source-verified]**
- Fee account is generic `professional_fees`; `ledger.ts#CHART_OF_ACCOUNTS:59-114` has no `lender_fees` account. **[source-verified]**

## Verdict

**Partial.** The waiver fee genuinely debits cash; the advertised rate step-up is invisible on a debt-free farm and `get_lender_status` does not expose `stepUpActive`/`interestSinceBreachCents` (F6).
