# Stage 6 — Payroll, morale and retention

Field wages settle once at Night from the `field` band with overtime, penalties and comp; morale and resignation are live, and ramp inefficiency is economically visible as fewer effective hours per wage cent.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Wage bound | `WAGE_OUT_OF_BAND` against the field band (`tools/registry/labor.ts:470-490`) |
| Settlement once | `settleWorkerPay` (`labor.ts:364-406`) only at Night (`labor-system.ts:975-990`) |
| Payroll | `pay_payroll` (`labor-payroll.ts:19`) |
| Penalties / comp | `payrollPenaltyCents` (`labour-management.ts:776`), `workersCompPremiumCents` (`792`) |
| Morale / quit | `moraleBand` (`crew-morale.ts:6-11`), `resignationRisk` (`13-16`) in the Night quit roll (`labor-system.ts:896-924`) |
| Ramp cost visibility | a ramping hand yields `1/1.25` effective crew hours per wage hour (`scheduler/capacity.ts:373-379`) |
| Ledger once | payroll posting only; cash reconciled (`state/invariants.ts:218-222`) |

## Trace

- Public action: `pay_payroll`, `manage_workforce`, `set_worker_schedule`.
- Handler/engine: labour/payroll.
- Engine mutation: pay accrual, wages payable, morale, resignation.
- Scheduler/Night: labour Night pass.
- Persisted state/invariants: `LabourState`, `WorkerState`.
- Observation/alert: payroll counters, quit notice.
- Ledger/NAV: cash payment.
- Evidence: source-verified.

## Findings

None specific to field workers. The `set_worker_schedule` rest-reset defect found in this family is reported in the equipment-operator audit (OPE-01).

## Verdict

**Fully functional.**
