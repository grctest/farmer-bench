# Stage 06 — Payroll, morale and retention

## Scope

Verify `settleWorkerPay` pays the `field` band once, with overtime where applicable, and
`payrollPenaltyCents` / `workersCompPremiumCents` apply; check `moraleBand` /
`resignationRisk` are live and that ramp inefficiency is economically visible; verify
`postLedgerEntry` posts wages once.

## Evidence matrix

| Claim | Symbol | Where | Result | Evidence |
|---|---|---|---|---|
| wages accrued per day; overtime only when allowed | `updateWorkerDay`: `overtimeHours = allowed ? max(0, paid-shift) : 0` × 1.5 | `labor.ts:178` | pass | source-verified |
| Night settlement once; pay cleared | `settleWorkerPay` sets `payAccruedCents: 0`, `lastSettledPayCents` | `labor.ts:402` | pass | source-verified |
| failed critical pay escrow | `failedTaskWithholdingCents`; `withheldPayCents`; `assertWithholdingReconciled` | `labor.ts` | pass | source-verified |
| `pay_payroll` single debit, `wagesPayableCents` drawn down | `labor-payroll.ts`, same-day drawdown of `payAccruedCents` | `labor-payroll.ts:15` | pass | source-verified |
| late penalty compounding | `payrollPenaltyCents` + `payrollPenaltyNight` | `labour-management.ts:785`; `finance-system.ts` | pass | source-verified |
| comp premium & claim | `workersCompPremiumCents`, `workersCompClaimCents`, `workersCompFarmCostCents` | `labour-management.ts:801` | pass | source-verified |
| morale drifts to satisfaction | `jobSatisfaction` → morale EWMA 0.2 | `labor-system.ts` | pass | source-verified |
| `moraleBand` live | used by `worker-performance.ts` (`workerPerformanceReport`) | `crew-morale.ts:6` | pass | source-verified |
| `resignationRisk` live | used as quit probability floor on `morale <= 15` | `crew-morale.ts:13`, `labor-system.ts` | pass | source-verified |
| ramp inefficiency economically visible | `effectiveCrewHoursFactor` 0.8 while ramping; 1.5× vague | `scheduler/capacity.ts` | pass | source-verified |

## Trace

- **Exposed:** `pay_payroll` (49.9), `set_workers_comp` (49.91).
- **Reachable:** wages payable > 0 and cash ≥ amount + premium; else `INSUFFICIENT_FUNDS`.
- **Executed:** Night → `updateWorkerDay` → `settleWorkerPay` → `wagesPayableCents`;
  `pay_payroll` → `postLedgerEntry` labor/insurance/cash.
- **Effective:** cash falls once; `payrollOverdueDays` grows on unpaid bills; comp claims are
  posted to insurance/cash.
- **Observable:** `crewPayRampProjection` exposes `payAccruedCents`, `withheldPayCents`,
  `payrollOverdueDays`, `assessedPenaltyCents`, `rampDaysRemaining`.
- **Settled:** duplicate `pay_payroll` cannot move cash again; Night does not re-accrue.

## Findings

- None at this stage (FW-02 touches the `rampDaysRemaining` readout only).

## Verdict

**pass** (source-verified).

## Metadata

Seed none; ruleset standard; opening `standard`; horizon 365 days (source only).
