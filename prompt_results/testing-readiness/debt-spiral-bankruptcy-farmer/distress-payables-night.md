# Distress, payables and Night settlement

Docs: `lat.md/finance.md#Night settlement`, `lat.md/finance-night.md`,
`lat.md/scoring.md#NAV and outcomes`.
Source: `src/farmbench/engine/finance-system.ts`, `finance/lending-night.ts`,
`finance/obligations-night.ts`, `credit.ts`, `finance.ts`.

## Ordered Night

`createFinanceSystem` (`finance-system.ts:130-195`) runs only at Night and in one fixed
order: complaints, financial lifecycles, structure wear, insurance billing, payroll
penalty, insurance settlement, tax audit, lease rent, patronage, theft, grant receipts,
inspection lottery, disposal compounding, CRP rental, machinery lease, property tax,
upkeep reserve, status notices, **interest accrual**, settlement sweeps, consultation/
advice/manure/market/inventory/strip-trial auxiliaries, then **covenantsNight last**
(`:182-193`). The comment at `:190-191` explains why: covenant and insolvency
finalization must see the complete Night.

Interest accrues once per Night:
`interestAccrualNight` (`lending-night.ts:63-103`) applies the operating-line rate
(prime 8% + rating spread + step-ups + package spread, times standing), then
`accrueTermLoanInterest`, `accrueEmergencyMicroInterest`, `serviceDueTermLoans`,
`settleDueCreditDisbursements`, and finally sweeps negative cash into the line when
headroom exists.

Emergency micro interest is once per 10-day period, not per Night:
`accrueEmergencyMicroInterest` (`finance.ts:572-638`) skips a loan until
`absoluteDay >= microInterestChargedThroughDay + 10`. **Source-verified.**

## Overdraft distress

`applyOverdraftDistress` (`credit.ts:706-776`) requires cash < 0 **and**
`debtCents >= operatingLineCents` and `negativeCashDays >= OVERDRAFT_DISTRESS_DAYS`
(3), then posts a once-per-crop-year `OVERDRAFT_DISTRESS_FEE_CENTS` (10,000) fee and a
rating downgrade, stamped by `distress_fee:<yearIndex>`.

**Off-by-one (source-verified):** `covenantsNight` calls `applyOverdraftDistress`
(`lending-night.ts:167`) *before* it increments `negativeCashDays` for the current
Night (`lending-night.ts:176-179`), so the fee can only fire on the fourth consecutive
negative night, not the third. See finding DEB-03.

**Runtime not re-probed** for the multi-night distress sequence (would need a
line-exhausting run).

## Payable wall and cash-flow projection

`get_upcoming_obligations` reads `upcomingObligationItems`
(`finance/obligations-night.ts`), the same items the observation's `cashFlow` aggregates
and `project_cash_flow` combines with `buildCashFlowReport`.

**Runtime-probed (seed 1):**

```
get_upcoming_obligations -> one item: lease-rent-home_place_40-0-1, due day 1, 54,000c,
                            horizon 30, total 54,000, overdue 0
observation.cashFlow     -> {horizonDays, payableCents, overdueCents, runwayDays, critical:false}
                            (aggregate view, no item ids published)
project_cash_flow        -> basis "payables_only", receivablesModeled false,
                            obligations.items same lease id,
                            cashOnHand 10,000,000, projectedBalance 9,946,000, shortfall 0
```

The three agree on the payable set. `project_cash_flow` is deliberately payables-only
(no receivables model), so it is conservative but cannot promise future income.

## Ledger discipline

Every money move is a balanced posting (`ledger.ts#postLedgerEntry` rejects unbalanced
entries), and `finance.cashCents` is kept equal to the `cash` account by the invariant
hub (`lat.md/invariants.md#Invariant hub`). `borrow_operating_line` and
`repay_operating_line` moved cash/debt by exactly the amount in the runtime probe
(10,000,000 -> 10,100,000 cash, 100,000 debt; then back to 10,000,000 / 0).
