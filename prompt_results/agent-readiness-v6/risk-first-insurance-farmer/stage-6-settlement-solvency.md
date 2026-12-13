# Stage 6 - Settlement and solvency

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

## Evidence matrix

| Gate | Result | Item | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- |
| Settled once | Pass | crop premium | billed on the persisted due day, farmer-paid share only (gross x (1 - subsidy)); marker `premiumBilledYearIndex` stops a second bill | `finance/insurance-night.ts#insuranceBillingNight` (56-128) | source-verified |
| Settled once | Pass | indemnity | day-365 settlement: one cash / other-income post per policy, `settledYear` guard | `insurance-night.ts#insuranceSettlementNight` (131-377) | source-verified |
| Settled once | Pass | prevented planting | paid-key marker in `programsState.funds` written with the settlement | `insurance-engine.ts#settleDuePreventedPlanting` (681-830) | source-verified |
| Settled once | Pass | appeal | already-granted guard from notices | `insurance-engine.ts#insuranceAppealAlreadyGranted` | source-verified |
| Settled once | Pass | non-crop | settled-claim key checked before indemnity | `non-crop-insurance.ts:120-151` | source-verified |
| Settled once | Pass | lease rent | two installments (days 1, 215) through `leaseRentNight` | `finance/obligations-night.ts:64,353-...` | source-verified |
| Settled once | Pass | payroll / tax | `pay_payroll`, `file_tax_return` and the Night finance pass own their keys | `labor-payroll.ts`, `finance-tax.ts`, `finance-system.ts#createFinanceSystem` | source-verified |
| Payable wall | Pass | wall vs postings | `upcomingObligationItems` reads the same persisted due fields the Night postings consume (premium, rent, loan, payroll, scheduled) | `obligations-night.ts:67-290` | source-verified |
| Failure candidates | Pass | uncovered obligation | `postUncoveredObligation` posts once per source and year (`uncoveredObligationOnceKey`) instead of double charging | `obligations-night.ts:294-350` | source-verified |
| Solvency | Pass | liquidation order | cash, equipment, land, livestock, inventory; partial debt discharge leaves `remainingDebtCents` | `engine/fsa.ts#liquidationPriority` (214-226), `#debtDischarge` (229-244), `#insolvencyRecovery` (259-...) | source-verified |
| Solvency | Pass | terminal settlement | `terminalSettlementPayout` uses the same recovery, clamps payout to residual assets, and reports `SETTLED` or `LIQUIDATION_WINDOW_CLOSED` | `scoring.ts#terminalSettlementPayout` (1730-1785) | source-verified |
| Solvency | Pass | bankruptcy gate | `bankruptcyReason` first-applicable reason; the dispatcher and `endPhase` stop further mutation once bankrupt | `scoring.ts:1816-...`; `facade.ts:340-342`; `dispatcher.ts` | source-verified |
| Effective | Pass | grant receivables | disaster/aid payments record a receivable lag rather than instant cash where the program says so | `tools/registry/finance.ts:1704-1800` (`get_fsa_payment`), `disaster-aid.ts` | source-verified |

## Notes

- Every cash leg traced has a once key or a persisted marker; no double-settle path was found in source.
- The premium is billed even for a policy whose indemnity later voids (INS-01), which is the economic sting of that finding.
