# Stage 6 - Payroll, morale and retention

Stage verdict: **Fully functional** technically.

The underlying worker is paid from its hired band (no stockperson band), settles into the payable bill once, and morale/resignation are live. A quit leaves duties on the roster for reassignment and herd state intact.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Accrual / settlement | [[src/farmbench/engine/labor.ts#updateWorkerDay]] (158-190); [[src/farmbench/engine/labor.ts#settleWorkerPay]] (334-404); labor-system.ts:843-870. |
| Payroll | `pay_payroll` (labor-payroll.ts:19-227) with the 6% comp premium (labour-management.ts:584-586, 792-797) and `payrollPenaltyCents` (776-789). |
| Morale / quit | labor-system.ts:786-925; crew-morale.ts:6-16. |
| Quit recovery | Duties stay in `standingDuties`; `DUTY_UNAVAILABLE` and no_show are recorded; rebook or reassign through `manage_workforce` (workforce.ts:689-822).
| No band | labour.json:3-24. |

## Findings

None at Medium or above. The time-off settlement skip (labor-system.ts:745-772) is a shared Low-severity delay.
