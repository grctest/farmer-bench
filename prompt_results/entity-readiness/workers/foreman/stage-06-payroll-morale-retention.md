# Stage 6 — Payroll, morale and retention

Foreman wages settle once at Night through `settleWorkerPay`, with overtime premium, payroll penalty input and workers'-comp premium; morale and resignation risk are live and can actually remove the foreman.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Wage accrual | `updateWorkerDay` (`labor.ts:171-191`), overtime premium `dailyLaborCycle` (`labor-system.ts:172-205`) |
| Settlement once | `settleWorkerPay` (`labor.ts:364-406`) called only on Night (`labor-system.ts:975-990`), `wagesPayableCents` updated |
| Payroll payment | `pay_payroll` (`tools/registry/labor-payroll.ts:19`) |
| Late penalty | `payrollPenaltyCents` (`labour-management.ts:776`), posted by finance (`labor-system.ts:1080-1125`) |
| Workers' comp | `workersCompPremiumCents` (`labour-management.ts:792`), claims for serious injuries (`labor-system.ts:1025-1080`) |
| Morale band | `moraleBand` (`crew-morale.ts:6-11`), shown in `worker-performance.ts:391` |
| Resignation | `resignationRisk` (`crew-morale.ts:13-16`) used in the Night quit roll (`labor-system.ts:896-924`); accrued wages stay payable |
| Wage band | hire validates against the labour catalog bands (`hireWorker`, `labour-management.ts:22+`) |

## Trace

- Public action: `pay_payroll`, `manage_workforce`, `set_workers_comp`.
- Handler: `labor-payroll.ts`; `labor.ts`.
- Engine mutation: `payAccruedCents`, `wagesPayableCents`, `resignedDay`, morale.
- Scheduler/Night: labour Night pass.
- Persisted state/invariants: `LabourState`, `WorkerState.morale/resignedDay`.
- Observation/alert: `WORKER_QUIT` notice, payroll counters, morale band in status.
- Ledger/NAV: wage payment and penalty ledger entries.
- Evidence: source-verified.

## Findings

None. The retention loop is real (quit removes the worker), not notice-only.

## Verdict

**Fully functional.**
