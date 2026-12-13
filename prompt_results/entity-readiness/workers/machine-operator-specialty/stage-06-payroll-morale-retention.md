# Stage 6 - Payroll, morale and retention

Stage verdict: **Fully functional** technically.

Wages post once, morale and reliability respond to pay, fatigue and incidents, and firing keeps the final pay while a rehire gets a fresh id.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Accrual / settlement | [[src/farmbench/engine/labor.ts#updateWorkerDay]] (158-190); [[src/farmbench/engine/labor.ts#settleWorkerPay]] (334-404); labor-system.ts:843-870. |
| Payroll | `pay_payroll` (labor-payroll.ts:19-227), comp premium (labour-management.ts:584-586, 792-797), late fee (776-789). |
| Morale / quit | labor-system.ts:786-925; crew-morale.ts:6-16. |
| Fire / rehire | `fire_worker` keeps final pay (labor.ts:1061-1120); rehire allocates a new id above the high-water sequence. |

## Findings

None.
