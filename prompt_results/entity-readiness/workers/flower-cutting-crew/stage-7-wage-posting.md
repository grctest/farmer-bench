# Stage 7 - Cost posting: wages and owner labour

Question: do `settleWorkerPay` and `ownerLaborCostCents` post the wage/owner-labour bill once per cut period through `postLedgerEntry`, with overtime and withholding reconciled by `assertWithholdingReconciled`, no caller-supplied zero wage, `payrollPenaltyNight` where applicable, and per-cut cost reaching `scoreFarmRun` net margin? Is owner labour costed consistently?

## Verdict

Partially functional. Hired wages settle once through the worker accrual and payroll path, but the cut period can be paid twice (contractor crew booking plus worker cut posting), and owner labour is explicitly unpriced by design (published constant 0), which I record as a design limitation rather than a hidden defect.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Cut pay accrues on worker | `postFlowerCutLabour` -> `updateWorkerDay` -> `payAccruedCents` (labor.ts:285-305) | source-verified | Pass |
| Pay released once | `labor-system.ts#createLaborSystem` accrues to `wagesPayableCents`; `pay_payroll` is the single debit (`tools/registry/labor-payroll.ts#laborPayrollToolEntries`) | source-verified | Pass |
| Withholding reconciliation | `labor.ts#assertWithholdingReconciled` used by the payroll/verify path | source-verified | Pass |
| Caller cannot set zero wage | `hire_worker` validates wage against catalog bands; `updateWorkerDay` reads `worker.hourlyWageCents` | source-verified | Pass |
| Late-pay penalty | `src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight` | source-verified | Pass |
| Wages reach net margin | Wages post to `labor`/`wages` accounts in the same ledger `scoreFarmRun` reads through NAV | source-verified | Pass |
| Crew cost posted | `harvest-logistics.ts#bookCustomCrew` posts `contractor_expense`/`cash` for the booked hand-harvest crew (`CUSTOM_CREW_COST_CENTS_PER_DAY` or `costCentsPerAcre × acres`) | source-verified | Pass |
| One labour charge per cut | Both the crew booking (48,000c/ac for cut_flowers) and the per-cut posting (12 h/ac wage) settle for the same 12 h/ac | source-verified | **Fail - FCC-07 (double charge)** |
| Owner labour costed | `labor.ts#OWNER_LABOR_COST_CENTS_PER_HOUR` = 0, `#ownerLaborCostCents` returns 0 (619-624); owner hours recorded by `ownerWorkOutcome` | source-verified | Published policy: unpriced |

## Trace

A cut with an employed worker adds hours × hourly wage to `payAccruedCents` with the 1.5 overtime multiplier; Night moves that to `wagesPayableCents` and `pay_payroll` releases it in one ledger debit. Before activation, the agent must have booked a custom harvest crew (the flower harvest returns `QUEUED` otherwise), which posts `contractor_expense`/`cash` at `max(45,000 × days, 48,000 × acres)`. The per-cut wage posting then charges the same 12 h/ac again. The two authorities are the duplicated `HAND_HARVEST_LABOUR` and `FLOWER_CUT_HOURS_PER_ACRE` tables (FCC-06).

Owner-only farms take the completion fallback: a cash `labor`/`cash` charge of `48,000 × acres / valueFactor`, with owner hours not recorded on the day seam and owner labour cost 0. That is consistent with the published owner constant but means the owner's cut is charged as a cash labour expense rather than an owner expense.

## Findings

- **FCC-07 (Medium)** - the same flower-cut labour is charged twice (crew booking + per-cut wage).
- **FCC-06 (Low)** - two per-acre rate authorities enable the duplication.

See [findings-and-fixes.md](./findings-and-fixes.md).
