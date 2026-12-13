# Stage 6 — Payroll, morale and retention

Wages settle once at Night from the `machinery` band with 1.5x overtime premium; penalties and workers' comp apply; morale and resignation are live. Wage-bound validation prevents a caller from setting a rate that mints or siphons cash.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Wage bound | `WAGE_OUT_OF_BAND` against the resolved band (`tools/registry/labor.ts:470-490`) |
| Settlement once | `settleWorkerPay` (`labor.ts:364-406`) only at Night (`labor-system.ts:975-990`) |
| Payroll payment | `pay_payroll` (`labor-payroll.ts:19`) |
| Penalties | `payrollPenaltyCents` (`labour-management.ts:776`) |
| Workers' comp | `workersCompPremiumCents` (`labour-management.ts:792`), claims (`labor-system.ts:1025-1080`) |
| Morale band | `moraleBand` (`crew-morale.ts:6-11`) |
| Resignation | `resignationRisk` (`crew-morale.ts:13-16`) in the Night quit roll (`labor-system.ts:896-924`) |
| Ledger once | `postLedgerEntry` from payroll only; cash reconciled by `assertStateInvariants` (`state/invariants.ts:218-222`) |

## Trace

- Public action: `pay_payroll`, `manage_workforce`, `set_workers_comp`, `set_worker_schedule`.
- Handler: labour/payroll registries.
- Engine mutation: `payAccruedCents`, `wagesPayableCents`, morale, resignation stamps.
- Scheduler/Night: labour Night pass.
- Persisted state/invariants: `LabourState`, `WorkerState`.
- Observation/alert: payroll counters, quit notice.
- Ledger/NAV: cash payment and penalty.
- Evidence: source-verified.

## Findings

- **OPE-01 (Medium):** `set_worker_schedule` writes `timeOffDays: numberArg(input,'timeOffDays',0)` and shift/housing unconditionally (`tools/registry/labor.ts:1000-1030`) while its description mentions only `escalationContact` (`964-966`). A call made to set a contact or shift silently cancels an approved rest booking (`rest_worker` sets `timeOffDays`, `labor.ts:864-870`).

## Verdict

**Partially functional.** Payroll and retention are sound; the schedule writer can silently erase rest state (OPE-01).
