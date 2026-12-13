# Stage 12 — Economics, profit, invariants and repeatability

Operator wages at the `machinery` band, overtime, penalties, comp and no-show/injury losses are real cash and state paths; certifications, skill, fatigue and performance persist across ticks and year boundaries under the worker invariants. No fixed-seed season was run.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Wages | `settleWorkerPay` (`labor.ts:364-406`) → `pay_payroll` (`labor-payroll.ts:19`) |
| Overtime | `dailyLaborCycle` premium (`labor-system.ts:172-205`) |
| Penalties / comp | `payrollPenaltyCents` (`labour-management.ts:776`), `workersCompPremiumCents` (`792`) |
| No-show / injury losses | `noShowProbFor` (`task-assignments.ts:439-446`), `rollInjury` (`labor-system.ts:253-323`) |
| Durable certs/skill | `WorkerState.certifications/skill/fatigue` persisted; no year-boundary reset found in the labour pass (`labor-system.ts:1128-1175`) |
| Invariants | worker/subscription/sensor invariants (`invariants-sensing-marketing-water.ts:71`; `invariants-community.ts:284`), cash reconciliation (`invariants.ts:218-222`) |
| Guard paths | spray certs, haul skill/CDL, exhaustion, over-cap, failed review all refuse safely (stages 2, 10) |
| Repeatability | same code paths for a second season; no run executed under the source-only rules | not re-probed |

## Trace

- Public action: full season loop.
- Handler/engine: labour, payroll, scheduler.
- Scheduler/Night: every Night.
- Persisted state/invariants: `labour`, `workerSeams`.
- Observation: profit/NAV readouts.
- Ledger/NAV: wages, penalties, comp, hire fees.
- Evidence: source-verified; economic result not re-probed.

## Findings

- The operator's costs are real and bounded; its economic value depends on completed work, which no artifact here measures. Economic viability is **not demonstrated**.

## Verdict

**Partially functional** overall for the entity, driven by OPE-01; all guard paths fail safely.
