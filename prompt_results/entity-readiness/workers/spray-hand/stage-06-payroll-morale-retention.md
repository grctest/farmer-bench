# Stage 6 - Payroll, morale and retention

Stage verdict: **Fully functional** technically.

Wages accrue on the worker, settle once per Night into the payable bill, and are paid through one tool with the comp premium. Morale, reliability and attrition respond to pay, fatigue and incidents. Firing keeps the accrued final pay and a rehire is a fresh `W-` id - nothing is reconstructed.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Accrual / settlement | [[src/farmbench/engine/labor.ts#updateWorkerDay]] (158-190); [[src/farmbench/engine/labor.ts#settleWorkerPay]] (334-404); labor-system.ts:843-870. |
| Payroll | `pay_payroll` (labor-payroll.ts:19-227) with 6% comp premium (labour-management.ts:584-586, 792-797) and `payrollPenaltyCents` (776-789). |
| Morale | EWMA toward job satisfaction (labor-system.ts:786-822); `moraleBand`/`resignationRisk` (crew-morale.ts:6-16); quit at morale <= 15 (labor-system.ts:900-925). |
| Reliability / no-show | `rollWorkerReliabilityNight` folds attendance into the seam (task-assignments.ts); `noShowProbFor` reads it. |
| Fire / rehire | `fire_worker` keeps final pay and marks `employed: false` (labor.ts:1061-1120); `hire_worker` allocates a new id above the high-water sequence (labor.ts:632-651; core/ids.ts:nextSequenceNumber). |

## Findings

None.
