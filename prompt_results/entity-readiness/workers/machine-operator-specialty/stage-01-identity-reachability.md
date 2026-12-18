# Stage 1 — Identity, role and reachability

**Question:** Is `machine_operator` a distinct production specialty (minSkill 0.6, "Field and harvest machinery"), loadable/provider-visible, hireable/assignable through `manage_workforce`, backed by a unique `WorkerState` with a specialty on the worker seam, gated by `workerAvailable`, with no alias collapse, and reachable in the opening state without caller-forged qualifications?

## Evidence matrix

| Check | Evidence (file / symbol) | Class |
|---|---|---|
| Specialty definition | `engine/workforce.ts#WORKER_SPECIALTIES` (39–46) — `machine_operator: { label: 'Field and harvest machinery', minSkill: 0.6 }` | source-verified |
| Closed vocabulary / no alias | `#isWorkerSpecialtyId` uses `Object.hasOwn`; five keys, no synonym for machine_operator | source-verified |
| `manage_workforce` can hire/assign | `tools/registry/workforce.ts#workforceToolEntries` cases `hire` and `specialty`; description explicitly names `machine_operator`; `hire` reuses `labor.ts#hire_worker` then `setWorkerSpecialty` | source-verified |
| Worker identity | `engine/labor.ts#WorkerState` (80–131) has unique `id`, `role`, `skill`, `employed`; `hire_worker` allocates `W-<seq>` and rejects duplicates (`tools/registry/labor.ts:622–641`) | source-verified |
| Specialty on worker seam, not WorkerState | `engine/state/foundation-seams.ts#WorkerSeamState` (374+); `workforce.ts#setWorkerSpecialty` writes seam via `upsertWorkerSeam`; `WorkerState` has no `specialty` field | source-verified (MO-03) |
| Role-free specialty | `setWorkerSpecialty` checks employed + skill floor only, never `worker.role` | source-verified (MO-03) |
| Availability gate | `labor.ts#workerAvailable` (499): employed, no injury/illness/timeOff, fatigue < 90, `hours <= shiftHours*1.5` | source-verified |
| Opening-state reachability | `manage_workforce` phase M/A/E with no `available`/`prerequisite`; no hidden certification for this role (`operatorQualifiedForOperation` cert gates only for spray/haul) | source-verified |

## Complete trace

- **Public tool/action + schema:** `manage_workforce { action:'hire'|'specialty', specialty:'machine_operator', workerId, role:'operator' }`; `hire_worker { role:'operator', skill }`; keys admitted by `input-schema-fallbacks.json#tools.manage_workforce`.
- **Registration / availability:** one `workforceToolEntries` entry at order 98.1; `TOOL_BY_NAME` duplicate guard; `providerVisibleTools` admits it.
- **Handler:** `workforce.ts#workforceToolEntries.invoke` → `setWorkerSpecialty`.
- **Engine mutation:** `upsertWorkerSeam` writes `workerSeams[].specialty`; hire writes `labour.workers[]` and a `labor`/`cash` ledger pair.
- **Scheduler/Night caller:** none writes the specialty; `operatorQualifiedForOperation` reads the seam; Night `advanceStandingDuties` reads role/skill through `careTaskBlocker`.
- **Persisted state/invariants:** `assertWorkerSeamsState` in `state/invariants-foundation.ts` validates seam ids/ranges; `assertStateInvariants` runs each tick.
- **Observation/alert:** `observe.ts#CrewReadinessObservation.specialty`/`qualifiedOperations`; enabling hint `manage_workforce action=specialty` used by field-work and livestock tools.
- **Ledger/NAV:** hire cost once; specialty assignment cost 0.
- **Exact source symbols:** `WORKER_SPECIALTIES`, `setWorkerSpecialty`, `WorkerState`, `WorkerSeamState`, `workerAvailable`, `workforceToolEntries`, `hireWorker`.

## Assessment

**Partial.** Identity, floor, label, visibility, hireability and availability are all present and source-verified. The role is not persisted on `WorkerState` and any role with skill ≥ 0.6 can hold it (MO-03); the hire+specialty composition can also partially commit (MO-08). No alias collapses it into a generic field hand or spray hand.
