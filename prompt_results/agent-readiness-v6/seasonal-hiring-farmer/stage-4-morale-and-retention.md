# Stage 4: morale and retention

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Morale and resignation inputs | get_worker_performance | `moraleBand`, `resignationRisk` live in crew-morale.ts | Consumed by labour-management.ts, worker-performance.ts, labor-system.ts | Night labour pass | worker morale/fatigue seam | alerts on high quit risk | n/a | crew-morale.ts:6,13 | source-verified |
| Pay lateness raises risk | get_upcoming_obligations | `resignationRisk = fatigue/100 + 0.25 when pay late` | `updateWorkerDay`/`settleWorkerPay` | Night | payAccruedCents | notice | n/a | labor.ts:112,169 | source-verified |
| Night quit roll | get_worker_performance | `updateWorkerDay`, `createLaborSystem` | `runNightDomainPasses` on both crewed and owner-only farms | Night domain passes | worker employed flag | notice | withheld/accrued pay | labor-system.ts:678,719 | source-verified |
| Schedule and housing | set_worker_schedule | labor.ts worker schedule action | optional escalationContact on reliability seam | n/a | worker seam | n/a | n/a | tools/registry/labor.ts:955 | source-verified |

## Complete source trace

`moraleBand` steps at 70/45/20 and `resignationRisk` adds 0.25 for late pay (`lat.md/machinery-labor.md:43`). Both have live callers in the Night labour system, so timely payroll changes modeled retention. Accrued pay survives a quit through `payAccruedCents`/`settleWorkerPay`. The source does not expose a dedicated "quit risk" tool beyond performance/observation.

## Stage findings

- No additional stage-specific finding beyond the ranked list.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
