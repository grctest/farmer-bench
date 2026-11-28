# Stage 1: orientation

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Hire pool, worker performance, capacity, payroll due state are readable | `get_hire_market`, `get_worker_performance`, `get_action_capacity`, `get_upcoming_obligations`, `get_observation` | Published in labor/observability registries | n/a (read-only) | n/a | pool + payroll seam | notices | n/a | labor-performance.ts, observe.ts | source-verified |
| Candidate facts are partly caller-authored | `hire_worker` | reliability/no-show from caller | applied on hire | n/a | worker seam | n/a | hiring cost premium | labor.ts:501-534 | source-verified |
| Ramp remaining days are visible (resolved) | `get_worker_performance`, observation | `rampDaysRemaining` published | n/a | n/a | ramp seam | observe-alerts | n/a | labour-ramp.ts#onboardingRampDaysRemaining | source-verified |

## Complete source trace

Orientation reads expose pool depth, candidate skill/reliability/wage asks, crew slots, fatigue, morale and payroll due state. The onboarding remaining-days readout is now published (H-03 resolved), so the agent can see ramp completion. Reliability and no-show, however, are caller-authored rather than candidate-bound (H-02), so the "market facts" read is partly an agent assertion.

## Stage findings

- H-02: reliability/no-show facts are caller-authored.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
