# Stage 6 — Payroll, morale and retention

## Scope

`settleWorkerPay` pays the `logistics` band once, with overtime where applicable;
`payrollPenaltyCents` and `workersCompPremiumCents` apply; `moraleBand` /
`resignationRisk` are live; no-show/quit on a haul day leaves the load
recoverable; per-diem is genuinely not simulated; `postLedgerEntry` posts wages
once.

## Trace

- `labor.ts#settleWorkerPay` — withholds failed-critical pay, zeroes
  `payAccruedCents`, sets `lastSettledPayCents`.
- `labor-system.ts` Night — accrues `wagesPayableCents`, quotes
  `payrollPenaltyCents`, `workersCompPremiumCents`, posts comp claims; quit roll
  via `resignationRisk` when `morale <= QUIT_MORALE_FLOOR`.
- `registry/labor-payroll.ts#pay_payroll` — caps `amountCents` at
  `wagesPayableCents`, posts the `labor` debit + comp premium, draws down
  `payAccruedCents` so Night cannot double-charge.
- `moraleBand` (`crew-morale.ts`) surfaces through `workerPerformanceReport`;
  `resignationRisk` is used in the Night quit roll and observation.
- No-show: scheduler pauses the order with `operator_no_show`; load stays.
- Per-diem: no `perDiem` / `per-diem` occurrence in `src/` or `lat.md/`.
  **Housing modifier exists** (`labor.ts#housing`, `-10` morale when `none`) —
  LOG-12.

## Evidence matrix

| Check | Source | Evidence | Result |
|---|---|---|---|
| Wage band paid once | `pay_payroll` + `settleWorkerPay` | source-verified | Pass |
| Overtime premium | `dailyLaborCycle` | source-verified | Pass |
| Late penalty | `payrollPenaltyCents` in `finance/payroll-night.ts` | source-verified | Pass |
| Comp premium | `workersCompPremiumCents` | source-verified | Pass |
| Morale band live | `moraleBand` → `workerPerformanceReport` | source-verified | Pass |
| Resignation risk live | Night quit roll | source-verified | Pass |
| No-show leaves load | `operator_no_show` pause | source-verified | Pass |
| Per-diem absent | zero occurrences | source-verified | Pass |
| Housing absent | `WorkerState.housing` exists | source-verified | **Contradiction — LOG-12** |

**Stage verdict: Fully functional (static), with Low doc drift (LOG-12).**
