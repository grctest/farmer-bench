# Stage 6 - Payroll, morale and retention

Stage verdict: **Fully functional** technically.

The driver's pay accrues at the hired wage, settles once into the payable bill, and is paid through one tool with a comp premium. Morale and resignation are live. No per-diem line exists anywhere.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Accrual | [[src/farmbench/engine/labor.ts#updateWorkerDay]] (158-190); overtime premium once per day in `dailyLaborCycle` (labor-system.ts:172-205). |
| Settlement | [[src/farmbench/engine/labor.ts#settleWorkerPay]] (334-404) -> `wagesPayableCents` once per Night (labor-system.ts:843-870). |
| Payroll | `pay_payroll` posts `labor` debit / `cash` credit plus a 6% comp premium on the covered share (labor-payroll.ts:19-227; labour-management.ts:584-586, 792-797). |
| Penalty | 7-day deadline and compounding late fee (labour-management.ts:576-589, 776-789; finance/payroll-night.ts). |
| Morale / quit | `jobSatisfaction` -> EWMA -> quit at morale <= 15 (labor-system.ts:786-925; crew-morale.ts:6-16). A haul-day quit leaves the load on the order, reassignable through `delegate_work_order`. |
| Worker comp | `workersCompPremiumCents` and `workersCompClaimCents` (labour-management.ts:799-838) with the injury hook (labor-system.ts:948-1006). |
| Per diem | No `per diem`/`perdiem` symbol, field or cost exists in `src/farmbench` or `lat.md` (zero matches) - genuinely not simulated, not hidden. |

## Findings

None at Medium or above. The time-off settlement skip noted for the livestock worker
(labor-system.ts:745-772) applies equally here and is a Low-severity delay, not a loss.
