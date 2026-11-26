# Stage 11 — Observation, status, and the next enabling tool

**Stage verdict:** Partially functional. Role, fatigue, morale, performance, qualification and review backlog are disclosed with a working enabling-tool alert; span usage, the allowlist/blocklist, the autonomy policy and per-chore skill floors are not disclosed (FW-05).

## What the stage must do

`buildObservation`/`runTick` must disclose foreman role, span usage, allowlist/blocklist, autonomy policy, review backlog, morale, fatigue and availability, and the owning tool must surface the next enabling action. Alerts must be specific about which gate closed and require no hidden state to recover.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `readiness.crew` publishes role, skill, fatigue, certifications, managerId, morale, performance, spendLimit, qualifiedOperations | `observe.ts:733-752`; `observe-views.ts:1917-1935`; `observe.ts:1515-1518,1829-1837` | source-verified |
| Review backlog with ids + medium alert naming `get_task_queue`/`verify_task` | `observe.ts:1519-1523,1838-1845`; `observe-views.ts:2114-2125` | source-verified |
| Enabling tools on rejection codes (`pay_payroll`, `activate_work_order`, `rest_until_fit`, `promote_worker`/`hire_worker`) | `labor-system.ts:993-1005`; `payroll-night.ts:143-154`; `delegation.ts:283-289`; `labor-performance.ts:94-103` | source-verified |
| `get_org_chart` exposes direct reports (span usage) via read tool, not observation | `tools/registry/delegation.ts:88-101`; `delegation.ts:93-112` | source-verified |
| `get_worker_performance` exposes scores/failed reviews but not `reviewThreshold`/`autoVerify` | `labor-performance.ts:108-143` | source-verified |
| No `span`, `allowlist`, `blockedOperations`, `reviewThreshold` or `autoVerify` field in `Observation` | `observe.ts:1515-1537,1826-1845` (field inventory) | source-verified |
| Runtime prompt/dispatcher disclosure | none — no authorized probe | not re-probed |

## Full trace

**Public tool / action + exact schema.** `get_org_chart` (domain `labor`, phase `*`, read-only, `tools/registry/delegation.ts:88-101`, generated schema `{action}` + COMMON). `get_task_queue` (`:104-129`, `{status}`). `get_delegation_status` (domain `delegation`, phase `*`, `:296-341`, `{workerId,status}`). `get_worker_performance` (`labor-performance.ts:108-146`, `{workerId}`). `get_hire_market` has a hand-written closed schema (`labor.ts:534-548`) exposing `seasonPhase`, `index`, `dry_run`.

**Registration / availability predicate.** Each registered once (`registry.ts:432-441`); read tools have no state predicate and are callable in every phase (`isToolAvailableInPhase`), while write-side counterparts are hidden until first hire (`delegation.ts:33-34,63-64,250-252`). Provider visibility via `registry.ts:520-522,586-599`.

**Handler.** Read handlers project state without mutation: `orgChart(state)` (`delegation.ts:93-112`), `delegationView` (`:115-127`), `workerPerformanceReport` (`worker-performance.ts:296-331`), `delegationQuality` (`:61-77`). `get_delegation_status` merges runner delegation records with the same `delegationView` supervisors, so both readouts agree (`delegation.ts:314-337`; `lat.md/scheduler.md:55`).

**Engine mutation.** None — all stage-11 tools are `readOnly:true` or `get_*` (`registry.ts:553-555`). `buildObservation` is a projection (`observe.ts:1669`).

**Scheduler / Night caller.** `runTick` calls the observation/reporting pass after systems (`tick.ts:26-43,80-106`); the dispatcher rebuilds the observation per round and trims by context window (`tools.md:24`; `remediation-state.md:21`). No span/policy fields are added in this path.

**Persisted state + invariants.** Observation reads `state.labour`, `state.workerSeams`, `state.taskAssignments`, `state.extendedSystems.wellbeing`; all invariant-checked by `assertStateInvariants` (`invariants.ts:89,104`). `observe.ts` sorts notices by code units for determinism (`design-decisions.md:29`).

**Observation / alert.** The gap is the finding: `CrewReadinessObservation` has no `directReports`/span field (`observe.ts:733-752`), `Observation` has no allowlist/blocklist/autonomy fields (`observe.ts:1515-1537`), and `get_worker_performance` omits policy values (`labor-performance.ts:129-142`). The review backlog alert is specific (`observe-views.ts:2118-2123`), so recovery from a critical review is disclosed; recovery from a blocked spray/harvest or a full span is discoverable only through handler rejection codes, not pre-action observation (FW-05).

**Ledger / NAV settlement.** Read-only; no postings. NAV readout follows the terminal-basis rule (`observe.ts`; `scoring.ts:813,1302`). No mint.

**Exact source symbols.** `buildObservation` `observe.ts:1669`; `CrewReadinessObservation` `:733`; `Observation.reviewBacklog` `:1520`; `allAlerts`/`reviewBacklogAlert` `observe-views.ts:2127,2114`; `get_org_chart` tool `tools/registry/delegation.ts:91`; `get_worker_performance` tool `labor-performance.ts:112`; `delegationView` `delegation.ts:115`. All `source-verified`.

## Gate detail

- **Exposed:** pass — all read tools registered once with provider-visible schemas.
- **Reachable:** pass — no state prerequisites; available in every phase.
- **Executed:** pass — projections read persisted truth; no hidden-state lookups.
- **Effective:** partial — most state is visible, but the agent cannot see span usage, blocklist or policy before acting (FW-05).
- **Observable and recoverable:** partial — alerts/rejections carry enabling tools; pre-action disclosure incomplete.
- **Settled and durable:** pass — read-only; no postings.
- **Repeatable and economical:** technical pass; economic Not verifiable.

## Findings touching this stage

FW-05 (Medium), FW-04 (Medium). See `findings-and-fixes.md`.
