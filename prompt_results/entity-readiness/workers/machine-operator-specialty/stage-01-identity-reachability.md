# Identity, role and reachability.

## Scope

Verify `WORKER_SPECIALTIES.machine_operator` is a distinct production specialty with `minSkill = 0.6` and description "Field and harvest machinery", that it is loadable and provider-visible, and that `manage_workforce` can hire or assign it. Check that the worker is a `WorkerState` with a unique ID and a specialty recorded on the worker seam (`WorkerSeamState`), that `workerAvailable` gates it, and that no alias collapses machine_operator into a generic field worker, a spray hand or a contractor. Confirm the role is reachable in the opening state without caller-forged qualifications or hidden prerequisites.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
|---|---|---|---|
| Exposed | `tools/registry/workforce.ts#manage_workforce` (domain labor, phase M/A/E) | source-verified | Pass |
| Exposed | `tools/registry/labor.ts#hire_worker` (`available: externalLaborAllowed`) | source-verified | Pass |
| Exposed | `engine/workforce.ts#WORKER_SPECIALTIES` (`machine_operator` minSkill 0.6, label "Field and harvest machinery") | source-verified | Pass (label, not `description`) |
| Reachable | `state.runConfig.allowExternalLabor !== false` opening default; no hidden prerequisite on labor tools | source-verified | Pass |
| Executed | `workforce.ts#setWorkerSpecialty` (enforces skill ≥ 0.6), `labour-management.ts#hireWorker`, `task-assignments.ts#upsertWorkerSeam` | source-verified | Pass |
| Effective | `scheduler/index.ts#operatorQualifiedForOperation` reads `workerSeams[].specialty` | source-verified | Pass |
| Observable | `manage_workforce action=status`, `get_worker_performance` | source-verified | Pass |
| Settled | `invariants.ts#assertStateInvariants` (unique worker ids), `invariants-foundation.ts#assertWorkerSeams` | source-verified | Pass |

## Trace

- Public tool: `hire_worker` / `manage_workforce action=hire`; schema admits
  `role`, `skill`, `hourlyWageCents`, `shiftHours`, and `manage_workforce` adds
  `specialty`.
- Handler: `registry/labor.ts` → `hireWorker`; `manage_workforce` re-runs it and
  then `setWorkerSpecialty` (rolls back on rejection).
- Mutation: `state.labour.workers` gains a `WorkerState` with a unique `W-<n>`
  id; `state.workerSeams` gains a `WorkerSeamState` with `specialty`.
- Gate: `operatorQualifiedForOperation` requires the mapped specialty and
  `worker.skill >= WORKER_SPECIALTIES.machine_operator.minSkill (0.6)`.
- Observation: `manage_workforce action=status` publishes specialty and min
  skill floor.
- Persistence: specialty lives on `WorkerSeamState`, not `WorkerState` (F-05).

## Outcome

**Functional (source-verified).** The role is a distinct production specialty
and is reachable from the opening state, but the specialty is seam-only and the
definition carries `label` rather than `description` (F-05). It is not collapsed
into a spray hand or contractor by any alias.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: functional
