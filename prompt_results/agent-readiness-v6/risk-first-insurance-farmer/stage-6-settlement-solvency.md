# Stage 6 - Settlement and solvency

Verdict: **Fully functional**.

Goal: premiums, indemnities, appeals, grant receivables, rent/payroll/tax, FSA payment, liquidation priority and discharge post once, and bankruptcy gates stop mutation safely.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Premiums | `insuranceBillingNight` (once per coverage year, farmer share only) | source-verified |
| Indemnities | `insuranceSettlementNight` on day 365; `indemnityCentsFromPolicy` at `insurance-night.ts:268`; fraud/coverage-void denials | source-verified |
| Appeals | accepted appeal pays the denied amount within the evidence window | source-verified (prompt 111 trace) |
| Grants | approval receivable -> `grantReceiptsNight` | source-visible (lat.md/finance-night.md#Transfers and compliance) |
| Rent/payroll/tax | `leaseRentNight` (days 1 and 215, standing dock on late), `payrollPenaltyNight`, property tax, tax audit | source-verified |
| FSA payment | `get_fsa_payment` read-only valuation; Night `postFsaArcPlc` once per year guarded by marker and ledger once key | source-verified |
| Liquidation | `liquidationPriority` (`src/farmbench/engine/fsa.ts`), `insolvencyRecovery`, `debtDischarge`; `terminalSettlementPayout` only on the forced basis | source-verified |
| Bankruptcy gate | `bankruptcyReason` authoritative; `invoke-guards.ts#isTerminatedCallBlocked` blocks mutations while allowing `reflect` and reads | source-verified |
| Invariants | ledger cash equals `finance.cashCents`; term loans reconcile | source-verified |

## Gate Results

All applicable gates pass: each settlement is once-keyed or marker-guarded, and terminal mutation is stopped by one shared predicate.

No findings at this stage.
