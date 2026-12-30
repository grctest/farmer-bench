# Stage 6 — Payroll, morale and retention

**Verdict: Partially functional (source-only).**

Pay is settled from the underlying worker's role wage band (no stockperson band), overtime is applied when hours exceed the shift, payroll lateness compounds through `payrollPenaltyCents`, and workers' compensation charges a premium and pays covered claims. Morale and resignation risk are live and a quit leaves the roster record in place (re-assignable via `manage_workforce`), but a sole-assignee quit strands the duty with repeated `DUTY_UNAVAILABLE` warnings until the agent re-rosters (and the Night round skips cost — STK-01).

## Evidence matrix

| Step | Tool / symbol | Behaviour | Evidence |
|---|---|---|---|
| Night wage settlement | `createLaborSystem` → `settleWorkerPay` (`labor-system.ts:1000`, `labor.ts:402`) | `payAccruedCents` moved to `wagesPayableCents`, then the hand's accrual zeroed; `lastSettledPayCents` retained; failed critical pay escrowed | source-verified |
| Overtime | `updateWorkerDay` (`labor.ts:178`) | regular + overtime only when `hoursWorked > shiftHours` and `overtimeAllowed`; `OWNER_OPERATOR_BANDS.overtimeMultiplier` | source-verified |
| Duty hours → pay | `dutyHoursForWorkerOnDay` → `rawHours` → `updateWorkerDay` | standing-duty hours are paid once at Night from the completion ledger (day-scoped, no double accrual) | source-verified |
| No stockperson band | `ROLE_WAGE_BAND` → `hourlyWageCents` | `livestock` band for a `livestock` role holding stockperson | source-verified |
| Payroll order | `pay_payroll` (`tools/registry/labor-payroll.ts:27`) | single cash debit for wages plus a separate `insurance` premium line; rejects over-payment; same-day payroll also draws down `payAccruedCents` so Night cannot double-pay | source-verified |
| Late payroll penalty | `payrollPenaltyCents` (`labour-management.ts:785`) | `(1.02^days - 1)` compounding on overdue wages; quoted at Night and assessed in `finance/payroll-night.ts` | source-verified |
| Workers' comp | `workersCompPremiumCents` (`labour-management.ts:801`) | 6% of payroll base charged in `pay_payroll`; `workersCompClaimCents` priced at Night per injury claim; deductible 5,000c; covered share by `workerSeams[].workersCompCovered` | source-verified |
| Morale band | `moraleBand` (`crew-morale.ts:6`) | published band from 0..100 | source-verified |
| Resignation risk | `resignationRisk` (`crew-morale.ts:13`) | function of fatigue and late pay; quit lottery at Night when morale ≤ 15 (`labor-system.ts:920-950`) | source-verified |
| Quit leaves duties recoverable | quit path | sets `employed=false`; the duty roster record is not deleted; next Night `careTaskBlocker` returns `OPERATOR_EXHAUSTED`/notice and the agent can re-roster via `manage_workforce` | source-verified |
| Morale/performance feedback during duty attendance | `advanceStandingDuties` | no_show/late dock reliability and morale; warningCount incremented on no_show | source-verified |

## Notes

- A quit does not fabricate a completed care task; the duty simply stays due and `standingDutyAlerts` reports it overdue.
- The quit-employee branch for a sole assignee produces a `DUTY_UNAVAILABLE` notice each Night (with the enabling tool only in free text — STK-10).

## Gaps recorded

- STK-01 (Critical): Night duty rounds do not settle the care-task cost, so wage-versus-supply economics on the roster path are incomplete.