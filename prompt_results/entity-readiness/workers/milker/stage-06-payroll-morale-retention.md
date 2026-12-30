# Stage 06 — Payroll, morale and retention

Prompt section 3.6.

Evidence class: **source-verified**.

## Evidence matrix

| Check | Result | Symbol | Evidence |
|---|---|---|---|
| Paid from the hired band | attendance pays `worker.hourlyWageCents` (from `ROLE_WAGE_BAND[role]`); no `milker` band exists | `engine/labor.ts#updateWorkerDay`, `#settleWorkerPay`; `engine/labour-management.ts#ROLE_WAGE_BAND` | source-verified |
| Night settlement | `settleWorkerPay` zeroes `payAccruedCents`, adds `wagesPayableCents`, sets `lastSettledPayCents` | `engine/labor-system.ts#createLaborSystem` | source-verified |
| Overtime | `updateWorkerDay` applies `overtimeMultiplier` only when `overtimeAllowed`; milking passes `overtimeAllowed: false` → never | `tools/livestock/registry-livestock.ts#collectLivestock` | source-verified |
| Payroll penalty | `payrollPenaltyCents` compounds `(1+rate)^days - 1`; quoted at Night (`payrollPenaltyQuoteCents`) and settled in `finance/payroll-night.ts` | `engine/labour-management.ts#payrollPenaltyCents`; `engine/finance/payroll-night.ts` | source-verified |
| Workers' comp premium | `workersCompPremiumCents(wagesPayable)` quoted at Night; claim priced on injury and covered/deductible by seam | `engine/labour-management.ts#workersCompPremiumCents`; `engine/labor-system.ts` | source-verified |
| Morale band | `moraleBand(morale)` at 70/45/20 | `engine/crew-morale.ts#moraleBand` | source-verified |
| Resignation risk | `resignationRisk(fatigue, payLate)` = `fatigue/100` + 0.25 if late; used in the Night quit lottery with `QUIT_PROBABILITY` floor when `morale <= QUIT_MORALE_FLOOR` | `engine/crew-morale.ts#resignationRisk`; `engine/labor-system.ts#createLaborSystem` | source-verified |
| Quit is recoverable | quit sets `employed=false`, notice `WORKER_QUIT`; the collect path falls back to `readyIds[0] ?? 'W-owner'` so production continues; a replacement can be hired and assigned | `engine/labor-system.ts`; `tools/livestock/registry-livestock.ts#collectLivestock` | source-verified |
| No-show probability | `noShowProbFor` reads seam `noShowProb` or 1-reliability; used by `rollTaskAttendance` in `planChore` | `engine/task-assignments.ts#noShowProbFor` | source-verified |

## Findings

- **MILK-11 (Low):** the milking settle passes `paidHours = whole-day hours` and
  `overtimeAllowed: false`, so the day wage posts on the first session and the
  overtime multiplier never applies to a milking hand.
- **MILK-08 (Medium):** fatigue — half of `resignationRisk` — does not accrue
  from parlour work.

## Stage verdict

**Functional** for payroll posting, penalties, comp, morale and quit recovery.
