# 06 — Payroll, morale and retention

**Stage verdict: Fully functional (source-verified).**

## Trace

| Step | Symbol / behaviour |
|---|---|
| Wage band | `hire_worker` clamps `hourlyWageCents` to the `ROLE_WAGE_BAND['foreman'] = 'machinery'` band (`labour-management.ts:134`, `tools/registry/labor.ts:463`). |
| Overtime | `updateWorkerDay` / planChore pay overtime at `overtimeMultiplier` above shift hours. |
| Settlement | Night loop calls `settleWorkerPay` (`labor.ts:402`): `payAccruedCents - withheld` moves to `labour.wagesPayableCents` once per Night; `withheldPayCents` holds failed-review escrow. |
| Cash | `pay_payroll` clears per-worker accrued pay and posts one `postLedgerEntry` (`ledger.ts:150`) debit to `wages` / credit to `cash`. The Night pass posts no cash for wages. |
| Late penalty | `payrollPenaltyNight` (`finance/payroll-night.ts:19`) posts an incremental `fines`/`cash` charge using `payrollPenaltyCents` (`:785`); the assessed high-water mark prevents double posting. |
| Workers comp | `workersCompPremiumCents` (`:801`) prices Night injury claims from `dailyWageCents`, `daysLost`, `covered`. |
| Morale / quit | `moraleBand` / `resignationRisk` (`crew-morale.ts:6,13`) feed the Night loop: at morale ≤ 15 a seeded draw < `max(0.05, resignationRisk)` marks the foreman `employed: false` with `resignedDay`; no-show uses `noShowProbFor`. |

## Evidence matrix

| Claim | Evidence class |
|---|---|
| Foreman paid at band once, no Night double-pay | source-verified |
| Penalty increments without double posting | source-verified |
| Morale/resignation risk produce real quit/no-show | source-verified |
| Wages payable lowers NAV | source-verified |
| Runtime payroll | not re-probed |

## Gaps

- **FOR-08 (Low):** `promote_worker` does not re-band an inherited wage.
