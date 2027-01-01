# Stage 1 — Orientation

Scope: `get_org_chart`, `get_task_queue`, `get_delegation_status`, `get_worker_performance`,
`get_action_capacity`, `get_observation` to discover supervisors, direct reports, task
status, review backlog, quality/reliability, spend authority and owner capacity. Verify
write-side delegation tools unlock only after a real hire, and that reads do not imply a
hierarchy the state lacks.

## Verdict for this stage (post-remediation)

**Implemented and verified.** LCF-08 (set_autonomy_policy availability) and LCF-09
(review-backlog alert enabling tool) are fixed and covered by regression tests; all six
reads remain registered, exported and reachable.

### Pre-remediation snapshot (2026-12-29)

**Partially functional / source-verified** (all six reads are registered, exported and
reachable; content is state-derived, not a static hierarchy). Runtime behaviour was not
re-probed.

## Evidence matrix

| Tool | Registration (file:line) | Domain / phase | Availability | Handler → engine | Persisted source | Observation surface | Evidence |
|---|---|---|---|---|---|---|---|
| `get_org_chart` | `tools/registry/delegation.ts:123` (order 114) | `labor` / `*` | none (read-only, always) | `orgChart` (`engine/delegation.ts:112`) | `state.labour.workers`, `state.workerSeams[].managerId` | returns `{nodes}` only | source-verified |
| `get_task_queue` | `tools/registry/delegation.ts:139` (order 115) | `labor` / `*` | none | filters `state.taskAssignments` (`delegationView`, `delegation.ts:134`) | `state.taskAssignments` | n/a | source-verified |
| `get_delegation_status` | `tools/registry/delegation.ts:335` (order 120.5), singly registered (shadow filtered at `tools/registry.ts:209`) | `delegation` / `*` | none (read-only) | `state.delegation.records` + `delegationView` | `state.delegation`, `state.taskAssignments` | n/a | source-verified |
| `get_worker_performance` | `tools/registry/labor-performance.ts:112` (order 49.54) | `labor` / `*` | none (read-only) | `workerPerformanceReport` (`worker-performance.ts:368`), `delegationQuality` (`:62`), `failedReviewWithholdingCents` | `state.workerSeams`, `state.labour.workers` | n/a | source-verified |
| `get_action_capacity` | `tools/registry/scheduler.ts:194` | `scheduler` / `*` | none (read-only) | `capacityResourcesForState`, `phaseCapacity`, `resolveOverheadReserveHours` | `state.labour`, fleet, `choreHoursByOperatorForState` | n/a | source-verified |
| `get_observation` | `tools/registry/observe.ts:328` | `observe` / `*` | none | `buildObservation` (`engine/observe.ts`) | all state | `reviewBacklog`, `readiness.delegationPolicies`, `owner` span/hours, `crewHint` | source-verified |

## Trace: hierarchy is state-derived, never implied

- `orgChart` builds the owner node synthetically from `ORG_OWNER_ID = 'W-owner'`
  (`engine/delegation.ts:34`) and iterates only `state.labour.workers` where `employed`.
  With `state.labour` absent (fresh farm), the chart is the single owner node — no phantom
  foremen.
- `managerFor` (`delegation.ts`) heals a dangling manager to the owner, so a stale seam
  cannot invent a supervisor.
- `delegationView` publishes `supervisors` as `[owner, ...nodes with directReports]`, and
  `tasks` as `.slice(-50)` of tickets with a defined `status`. Both `get_task_queue` and
  `get_delegation_status` call `delegationView`, so they cannot disagree.
- `get_observation` publishes `readiness.delegationPolicies` only when at least one
  employed foreman exists (`observe.ts:6501`), and `reviewBacklog` only when
  `criticalUnreviewed.length > 0` (`observe.ts:6511`).
- Write-side unlock: `assign_report`, `verify_task`, `report_task_blocker`,
  `request_task_clarification`, `refuse_task`, `reinstruct_task` and `delegate_work_order`
  all carry `available: state.labour?.workers.some(w => w.employed)`.
  `delegate_work_order` additionally requires `externalLaborAllowed(state)`.

## Gaps found in this stage

- **LCF-08 (Low):** `set_autonomy_policy` (`labor-performance.ts:70`) has **no** availability
  predicate, so it is advertised on a farm with no hires even though the handler always
  returns `FOREMAN_NOT_AUTHORISED` (`engine/worker-performance.ts:198`). Friction only —
  the rejection names the enabling tools.
- **LCF-09 (Low):** the `crew:review_backlog` alert (`engine/observe-views.ts:7553`) sets
  `enablingTool: 'get_task_queue'`, which is a read. The actionable tool is `verify_task`;
  `get_observation.readiness.reviewBacklog` already lists `taskIds`, so the extra hop is
  redundant but non-blocking.

## Runtime status

Not re-probed. No fixed-seed dispatcher call was made; the prompt does not authorise one
without explicit operator sign-off.

