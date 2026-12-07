# Stage: Night settlement, upkeep and bankruptcy

Docs: `lat.md/finance-night.md`, `lat.md/finance.md#Obligations, tax, and bankruptcy`,
`lat.md/machinery-labor.md#Inputs and upkeep`, `lat.md/scoring.md#NAV and outcomes`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Night pass runs every day via the finance system |
| Reachable | Yes | `createFinanceSystem` in canonical order (`tick.ts:47`) |
| Executed | Yes | composer runs Night wrappers (`finance-system.ts#createFinanceSystem`) |
| Effective | Yes | premiums, payroll, tax, obligations, upkeep, lending tail |
| Observable | Yes | notices + observation |
| Settled/durable | Yes | ledger postings |
| Repeatable/economical | Yes | once-keyed / idempotent where documented |

## Per-stage trace

- **Engine mutation:** the Night composer is a fixed sequence
  (`lat.md/finance-night.md#Night finance internals`): lifecycle/structure
  wear → insurance/payroll → tax/obligations → transfers/compliance → lending.
- **Upkeep debt:** `upkeepTimeWeightedDebtPoints`, `assetDebtHaircutPct`,
  `UPKEEP_ACCRUAL_CENTS_PER_POINT_WEEK` (`upkeep.ts`); done items and items
  inside the due window accrue nothing (`dueWindowOpen`).
- **Bankruptcy gate:** `bankruptcyReason` returns the first of
  `loan_default`, `payment_failure_cascade`, `insolvent` (insolventDays ≥ 3),
  `persistent_negative_cash` (cash < -200,000, debt ≥ operating line,
  negativeCashDays ≥ 5) (`scoring.ts:1516-1534`).
- **Consistency:** `isBankrupt` = `bankruptcyReason !== null`
  (`scoring.ts:786-788`); `endPhase` returns the run unchanged when bankrupt
  (`facade.ts:340-342`); the no-op loop breaks on the same function
  (`dispatcher-scripted.ts:89`); snapshots choose the forced basis from
  `isBankrupt` (`facade.ts:400`). Dispatcher, snapshots and scoring therefore
  agree.
- **Source symbol:** `src/farmbench/engine/scoring.ts#bankruptcyReason`,
  `src/farmbench/engine/facade.ts#endPhase`.
- **Evidence class:** source-verified.

## Notes

- Bankruptcy freezes the clock (`endPhase` returns unchanged), which the
  sleep/end-day cascade bounds rely on (`lat.md/simulation.md#Sleep and multi-day advance`).
- An idle farm's fixed obligations (tax, leases, interest) are the mechanism
  that can drive it terminal; whether it does within 365 days is **not
  re-probed**.
