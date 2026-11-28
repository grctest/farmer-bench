# Stage 8 — Task assignment, delegation and observation

## Claim under audit

Do `TASK_KIND_SPECS`, `setStandingDuty`, `delegation`/`ORG_OWNER_ID` and `buildObservation` make a cutting assignment, its hours, prerequisites and next enabling tool visible to the agent?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `task-assignments.ts#TASK_KIND_SPECS:55-130` | source-verified | `harvest_support:121` but no flower-cut kind (F-04) |
| `workforce.ts#setStandingDuty:296` | source-verified | accepts a `CareTask`, not a cut-round duty (F-04) |
| `delegation.ts#ORG_OWNER_ID:30` | source-verified | owner authority live |
| `observe-views.ts` crew/work-order slices | source-verified | `crewReadiness`, `workOrders`, `taskKindMinSkill` exposed (`:2759-2771`) |
| `tools/registry.ts#providerVisibleTools/#exportToolSchemas` | source-verified | `:736-737,802` |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Observable | workforce roster / assign task | labor tools | sets duty/task | Night duty hour roll | `state.labour`, task assignments | crew/work-order slices | n/a | `task-assignments.ts:55-130`, `observe-views.ts:2759-2771` | source-verified |

Generic assignment/delegation and observation are live, so a crew is not wholly invisible. But no cut-specific duty kind means the agent cannot see a flower-cut round with its hours/prerequisites as a managed assignment. **F-04 (High)**.

## Verdict

**Partially functional (source)** — generic visibility, no cut-specific duty. Runtime not re-probed.

## Regression scenarios

Positive: a posted `flower_cut_round` duty appears in observation with hours and enabling tool (after F-04). Negative: the cut assignment is invisible; test must fail.

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
