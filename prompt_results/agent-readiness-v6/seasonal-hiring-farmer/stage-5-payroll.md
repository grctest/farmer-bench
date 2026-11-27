# Stage 5 — Payroll — seasonal-hiring farmer

## Stage verdict

Partially functional.

## Scope

`pay_payroll` must settle integer wages before the seven-day deadline, post wages and covered-hand comp premiums separately, preserve partial-payment state and avoid duplicate charges; trace Night ageing, `payrollPenaltyNight`, comp claims, withheld pay and cash reconciliation.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `pay_payroll` in `laborPayrollToolEntries` `registry/labor-payroll.ts` | Exposed | source-verified |
| Provider schema / fallback / aliases | integer `amountCents` admitted | Admits keys | source-verified |
| Dispatcher validation | `validateToolArgs`, cash gate | Enforced | source-verified |
| Handler | `labor-payroll.ts:79` derives `coveredShare` and `workersCompPremiumCents` | Real handler | source-verified |
| Engine mutation | `settleWorkerPay` `labor.ts:125`; withholding `failedReviewWithholdingCents` `labor.ts:170` | Mutates cash | source-verified |
| Scheduler / Night caller | `payrollPenaltyNight` `finance/payroll-night.ts:15` from `finance-system.ts:117` | Runs | source-verified |
| Persisted state / invariants | `PAYROLL_DEADLINE_DAYS = 7` `labour-management.ts:534`; partial state | Guarded | source-verified |
| Observation | `upcomingObligationItems` `obligations-night.ts:55` | Partial | source-verified |
| Ledger / NAV / scoring | wages, premiums, claims and penalties reach `postLedgerEntry` once | Settled | source-verified |

## Positive path

Comp premiums are priced on the covered share (`labor-payroll.ts:79`), `payrollPenaltyCents` is incremental (`labour-management.ts:732`), and `payrollPenaltyNight` posts once per Night. `settleWorkerPay` preserves partial payment state.

## Negative / guard path

`upcomingObligationItems` pushes stamped payroll items only when `ordinal >= start` (`:63-75`); the `payroll-now` fallback (`:77-103`) fires only when no due stamp exists. An overdue stamped item can drop out of the payable wall, hiding the deadline from `get_upcoming_obligations`.

## Exact citations

- `src/farmbench/tools/registry/labor-payroll.ts` (`:79`)
- `src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight` (`:15`)
- `src/farmbench/engine/labour-management.ts#payrollPenaltyCents` (`:732`)
- `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` (`:55`)
- `src/farmbench/engine/labor.ts#settleWorkerPay` (`:125`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| SH-03 | High | Overdue stamped payroll can drop out of the payable wall; `payroll-now` fallback only for no-stamp case. |
