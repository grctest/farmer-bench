# Stage 12 — Economics, profit, invariants and repeatability

Field wages at the `field` band, ramp inefficiency, overtime, penalties and comp are real cash/state paths; ramp completion, skill, fatigue and soil-test latency persist across ticks and year boundaries under the invariants; guard paths fail safely. No fixed-seed season was run.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Wages | `settleWorkerPay` (`labor.ts:364-406`) → `pay_payroll` (`labor-payroll.ts:19`) |
| Overtime | `dailyLaborCycle` premium (`labor-system.ts:172-205`) |
| Ramp inefficiency | reciprocal crew factor (`scheduler/capacity.ts:373-379`) |
| Penalties / comp | `payrollPenaltyCents` (`labour-management.ts:776`), `workersCompPremiumCents` (`792`) |
| No-show / injury | `noShowProbFor` (`task-assignments.ts:439-446`), `rollInjury` (`labor-system.ts:253-323`) |
| Soil-test latency durable | `SoilTestRecord.availableAt` persisted and validated (`soil-test.ts:158`, `659-666`) |
| Invariants | worker/subscription/sensor invariants (`invariants-sensing-marketing-water.ts:71`), cash reconciliation (`invariants.ts:218-222`) |
| Guard paths | sub-skill, ramp, vague, cap, failed review all refuse safely (stage 10) |
| Repeatability | same code paths for a second season; no run executed under the source-only rules | not re-probed |

## Trace

- Public action: full season loop.
- Handler/engine: labour, scheduler, field work, payroll.
- Scheduler/Night: every Night.
- Persisted state/invariants: `labour`, `workerSeams`, `fields[].soilTests`.
- Observation: profit/NAV readouts.
- Ledger/NAV: wages, fees.
- Evidence: source-verified; economic result not re-probed.

## Findings

- Economic viability is **not demonstrated**: costs are real and bounded, but completed-crop value per field-worker hour was not measured.

## Verdict

**Partially functional** overall for the entity, driven by FW-01.
