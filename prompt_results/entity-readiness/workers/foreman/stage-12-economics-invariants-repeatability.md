# Stage 12 — Economics, profit, invariants and repeatability

Foreman wages, penalties, workers' comp and morale-driven retention all reach cash and state, span/policy/performance persist across ticks and year boundaries under the org invariant, and guard paths fail safely. No fixed-seed season was run, so repeatability and foreman profitability are not claimed.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Wage cash path | `settleWorkerPay` (`labor.ts:364-406`) → `wagesPayable` → `pay_payroll` (`labor-payroll.ts:19`) | source-verified |
| Penalties | `payrollPenaltyCents` (`labour-management.ts:776`) | source-verified |
| Workers' comp | `workersCompPremiumCents` (`labour-management.ts:792`), claims (`labor-system.ts:1025-1080`) | source-verified |
| Retention | `resignationRisk` (`crew-morale.ts:13-16`) in the Night quit roll | source-verified |
| Durable policy | `workerSeams.reviewThreshold/autoVerify/performanceScore` persisted; no year-boundary reset found | source-verified |
| Invariants | `assertOrgHierarchy` (`delegation.ts:146-181`), worker/subscription/sensor invariants (`invariants-sensing-marketing-water.ts:71`; `invariants-community.ts:284`) | source-verified |
| Review throughput | delegated review vs owner-only is structurally different (`verifyTask` owner unconditional vs foreman policy) (`delegation.ts:294-348`) | source-verified |
| Repeatability | same code paths for a second season; no fixed-seed run executed under the source-only rules | not re-probed |

## Trace

- Public action: full season loop.
- Handler/engine: labour, delegation, payroll.
- Scheduler/Night: every Night.
- Persisted state/invariants: `labour`, `workerSeams`, `taskAssignments`.
- Observation: profit/NAV readouts.
- Ledger/NAV: wages, penalties, comp.
- Evidence: source-verified; runtime repeatability not re-probed.

## Findings

- **FOR-01 (Medium, shared):** the override floor is capped by the subordinate's default performance, so the advertised "high-scoring foreman" refinement does not deliver at defaults.
- Economic viability of a foreman is **not demonstrated**: wage, penalty and comp costs are real, while the value of delegated review is throughput the audit cannot price without a run.

## Verdict

**Partially functional** overall for the entity; technical support is complete except FOR-01.
