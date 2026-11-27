# Stage 9 — Foreman duties reaching crops, herds, machines, and stakeholders

**Stage verdict:** Partially functional (leaning Not functional for the advertised domain effects). Only `records_filing` reaches a real engine; the other eight allowlisted chores are ticket/hours/pay records with no land-water, livestock, machinery or facility mutation (FW-01).

## What the stage must do

Water rounds must reach `land-water` state, `feeding_assist`/`forage_cut_check` must reach livestock systems, `parts_run`/`ditch_mowing` must reach machinery/facility state, and `records_filing` must reach records. `buildObservation` must report span usage, review backlog, blocked operations and the next enabling tool.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `records_filing` with a certification target calls `recordCertificationPractice` | `tools/registry/labor.ts:1005-1026` | source-verified |
| `night_check`/`lambing_watch` append owner exposure, not a livestock-state effect of the chore | `tools/registry/labor.ts:945-959`; `owner-exposure.ts` | source-verified |
| No consumer of `water_round`/`water_rounds`, `feeding_assist`, `forage_cut_check`, `parts_run`, `ditch_mowing`, `fence_patrol` or `lane_culvert_check` outside `assign_task` | full `src/` scan (only `records_filing` at `labor.ts:1006` matches a chore-kind branch) | source-verified |
| Every `assign_task` still appends a task ticket and worker fatigue/pay/morale | `tools/registry/labor.ts:886-944,960-1048` | source-verified |
| Review backlog + enabling tool published | `observe.ts:1519-1523,1838-1845`; `observe-views.ts:2114-2125` | source-verified |
| Span usage, allowlist/blocklist and blocked-operation reason absent from `buildObservation` | `observe.ts:733-752,1515-1523,1829-1845` (no such fields) | source-verified |
| Runtime water/feeding/parts state change from an assigned chore | none — no authorized probe | not re-probed |

## Full trace

**Public tool / action + exact schema.** `assign_task` (domain `labor`, action `assign`, phase `M/A/E`, `tools/registry/labor.ts:726-737`); generated schema admits `kind`/`task`, `targetId`/`target_id`/`herdId`/`fieldId`, `hours`/`duration`, `instructionText`, `stopRule`, `managerId`, `workerId` (`input-schema-fallbacks.json` `assign_task`). Domain reach requires the agent to name a target that the handler forwards only for `records_filing` (`:999-1026`).

**Registration / availability predicate.** One registration; `available = externalLaborAllowed && employed hand exists` (`labor.ts:732-734`). Provider-visible via `registry.ts:520-522,586-599`. No shadow registration.

**Handler.** `assign_task` validates kind, worker, supervisor and allowlist (`labor.ts:739-807`), calls `planChore` (`:821-853`), appends an instruction audit (`:878-885`) and a `taskAssignments` row (`:886-944`), then applies worker fatigue/pay/morale (`:960-970`). The only domain-dispatch branch is the `records_filing` certification case (`:1005-1026`); all other kinds fall through to `:1027-1048` with ticket/notice data only.

**Engine mutation.** Enforced mutations are: `taskAssignments` row, instruction audit, `labour.workers[].fatigue/payAccruedCents/morale`, optional `escalationContact` seam, optional owner exposure for night stock chores (`:945-959`), and optional certification practice record (`:1005-1026`). No call to `land-water`, livestock, machinery or infrastructure mutators exists for the other chore kinds (FW-01).

**Scheduler / Night caller.** `planChore` rolls attendance through `noShowProbFor`/`rollTaskAttendance` (`task-assignments.ts:760-767`, `:479-520`). Night `advanceDelegationNight` closes/fails overdue critical chores and `advanceWorkerPerformanceNight` grades them (`labor-system.ts:591-593`). No Night pass applies chore-kind domain effects.

**Persisted state + invariants.** Task tickets on `state.taskAssignments` (`invariants-extra.ts:483-554`); owner exposure seam bounded by `owner-exposure.ts`; certification practice rows bounded by the certification module. `assertStateInvariants` runs every tick (`invariants.ts:89,104`).

**Observation / alert.** `observe.ts` publishes role/fatigue/morale/performance/qualified ops and the review backlog with `enablingTool:'get_task_queue'` (`observe-views.ts:2114-2125`). It does not publish which chores are allowlisted/blocked or the current span usage; `get_org_chart` description merely states the rule (`delegation.ts:95`). An agent cannot see from observation why spray/harvest cannot be delegated (FW-05).

**Ledger / NAV settlement.** Chore pay accrues to `payAccruedCents` (`labor.ts:968`) and settles Nightly (`labor-system.ts:861-869`); certification filing posts no separate fee. No cash mint; no domain asset value is created by a chore (FW-01 economic consequence: supervisor throughput is paid for but produces no physical output in the audited path).

**Exact source symbols.** `assign_task` handler `tools/registry/labor.ts:728`; `planChore` `task-assignments.ts:673`; `recordCertificationPractice` call `labor.ts:1014`; `resolveOwnerExposure` call `:949`; `buildObservation` `observe.ts:1669`; `CrewReadinessObservation` `:733`; `reviewBacklogAlert` `observe-views.ts:2114`. All `source-verified`; the absent callers are an exhaustive source scan, `source-verified` by absence.

## Gate detail

- **Exposed:** pass — `assign_task` single registration with complete generated schema.
- **Reachable:** pass — after first hire, any allowlisted kind with a worker is accepted.
- **Executed:** pass — dispatcher routes to real handler; real ticket/worker mutation.
- **Effective:** **Not functional** for seven of eight domain effects (FW-01); pass for `records_filing`.
- **Observable and recoverable:** partial — review backlog present; allowlist/blocklist/span absent (FW-05).
- **Settled and durable:** pass — tickets and pay persist and invariant-check.
- **Repeatable and economical:** technical partial; economic Not verifiable — chore pay is real but no foreman-produced output is priced.

## Findings touching this stage

FW-01 (High), FW-05 (Medium). See `findings-and-fixes.md`.
