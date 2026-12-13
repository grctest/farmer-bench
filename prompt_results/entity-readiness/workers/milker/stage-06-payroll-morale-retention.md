# Stage 6 - Payroll, morale and retention

Stage verdict: **Fully functional** technically.

The underlying worker is paid from its hired role band (no milker band), settles once into the
payable bill, and carries the same morale/resignation machinery as any hand. A quit does not zero
herd production: the parlor herd keeps producing into its bucket and the collect path reports the
missing crew.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Accrual | [[src/farmbench/engine/labor.ts#updateWorkerDay]] (158-190); overtime premium once per day (labor-system.ts:172-205). |
| Settlement | [[src/farmbench/engine/labor.ts#settleWorkerPay]] (334-404) -> `wagesPayableCents` (labor-system.ts:843-870). |
| Payroll | `pay_payroll` posts wages plus the 6% comp premium (labor-payroll.ts:19-227; labour-management.ts:584-586, 792-797); late fee `payrollPenaltyCents` (776-789). |
| Morale / quit | EWMA and the morale <= 15 lottery (labor-system.ts:786-925; crew-morale.ts:6-16). |
| Quit recovery | Herd milk continues to accrue in its bucket; collect reports `SPECIALTY_REQUIRED`/`WORKER_UNAVAILABLE` with enabling tools (registry-livestock.ts:1355-1440). |
| No milker band | four catalog bands only (labour.json:3-24). |

## Findings

None at Medium or above. The time-off settlement skip (labor-system.ts:745-772) is shared with
every other worker and is a Low-severity delay.
