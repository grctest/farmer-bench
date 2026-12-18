# Stage 2 - Org design

Persona: large-crew owner-manager with multiple foremen. Seed `1`, ruleset `realism_v1`, standard opening, 365-day horizon (no run executed).
Verdict: **Partially functional** (the foreman tree, spans, cycle/unknown/non-foreman rejection and the shared status views work; the advertised recovery for an exhausted manager cannot be performed through the provider schema).

## Scope

`hire_worker role:foreman`, `promote_worker`, `assign_report`, `get_org_chart`, `get_delegation_status`, `get_task_queue`. Verify `OWNER_SPAN_OF_CONTROL` (10), `FOREMAN_SPAN_OF_CONTROL` (5), cycle/unknown-manager/non-foreman-supervisor/over-span rejection, and that both status tools derive the same hierarchy.

## Evidence matrix

| Gate | Public tool/action | Registration and availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `hire_worker role:foreman` | `src/farmbench/tools/registry/labor.ts:314`; role list includes `foreman` | wage band machinery; worker appended | foreman becomes a supervisor only while employed | Night pass | worker invariants | role in result | hiring cost | `src/farmbench/engine/labour-management.ts#ROLE_WAGE_BAND` | source-verified |
| Exposed | `promote_worker` | `src/farmbench/tools/registry/labor.ts:758`, order 47.1, phase `M/A/E` | flips an employed hand's `role` to `foreman`; refuses owner, fired or already-foreman | `labour.workers[].role` | - | role is persisted on the worker | `canSupervise: true`, `enablingTool: assign_report` | none | `src/farmbench/tools/registry/labor.ts#laborToolEntries` | source-verified |
| Exposed | `assign_report` | `src/farmbench/tools/registry/delegation.ts:27`, order 112, phase `M/A/E`, available after any employed hand | `src/farmbench/engine/delegation.ts#assignReport` | `workerSeams[].managerId` upsert | Night delegation pass | `src/farmbench/engine/state/invariants-extra.ts#assertDelegationState` -> `#assertOrgHierarchy` | `workerId`/`managerId` or a typed code | none | `src/farmbench/engine/delegation.ts#assignReport` | source-verified |
| Exposed | `get_org_chart` | `src/farmbench/tools/registry/delegation.ts:120`, order 114, phase `*` | `src/farmbench/engine/delegation.ts#orgChart` | none | - | reads healed manager chain | nodes with role, manager, direct reports | none | `src/farmbench/engine/delegation.ts#orgChart` | source-verified |
| Exposed | `get_task_queue` | `src/farmbench/tools/registry/delegation.ts:136`, order 115, phase `*` | filters tickets and calls `src/farmbench/engine/delegation.ts#delegationView` | none | - | reads task status | tasks + supervisors | none | `src/farmbench/engine/delegation.ts#delegationView` | source-verified |
| Exposed | `get_delegation_status` | `src/farmbench/tools/registry/delegation.ts:328`, order 120.5, phase `*`, `readOnly: true` | filters `state.delegation.records` and calls `delegationView` | none | - | reads persisted records | records, org supervisors, lifecycle tasks | none | `src/farmbench/tools/registry/delegation.ts#delegationToolEntries` | source-verified |
| Reachable | owner span | `src/farmbench/engine/delegation.ts#OWNER_SPAN_OF_CONTROL` = 10 | `SPAN_EXCEEDED` from `assignReport`; `assertOrgHierarchy` throws on a persisted over-span | no state change on rejection | - | hierarchy invariant | code | - | `src/farmbench/engine/delegation.ts:34,248-251,191-198` | source-verified |
| Reachable | foreman span | `src/farmbench/engine/delegation.ts#FOREMAN_SPAN_OF_CONTROL` = 5 | same | same | - | same | code | - | `src/farmbench/engine/delegation.ts:38,88-91` | source-verified |
| Reachable | unknown manager / non-foreman supervisor | `canSupervise` requires owner or an employed foreman | `MANAGER_NOT_FOREMAN` | no state change | - | raw seam checked before healing | code | - | `src/farmbench/engine/delegation.ts:57-65,239-241` | source-verified |
| Reachable | cycles / self-management | `assignReport` runs `assertOrgHierarchy` on the candidate state and maps a throw to `HIERARCHY_INVALID` | no state committed | - | - | cycle walk at `src/farmbench/engine/delegation.ts:215-225` | code | - | `src/farmbench/engine/delegation.ts:252-258` | source-verified |
| Reachable | exhausted manager | `supervisorAvailable` uses `workerAvailable` (injury, illness, leave, fatigue >= 90) | `MANAGER_EXHAUSTED` with `enablingTool: set_worker_schedule` | no state change | - | - | enabling hint | - | `src/farmbench/tools/registry/delegation.ts:58-61` | source-verified |
| Not admissible | recovery via `set_worker_schedule` | declared schema narrows to `worker_id` + `escalationContact`; `shiftHours`, `timeOffDays` and `housing` are dropped by `mutationToolArgKeys` because the description does not mention them | the hint names a tool that cannot change the manager's availability through the advertised schema | - | - | - | - | - | `src/farmbench/tools/registry/labor.ts:946-1043`; `src/farmbench/tools/registry.ts:391-413` | source-verified |
| Consistent | both status tools | `get_task_queue` and `get_delegation_status` both call `delegationView`, which builds `supervisors` from `orgChart` | - | - | - | - | same supervisor list | - | `src/farmbench/engine/delegation.ts:130-142` | source-verified |

## Full trace

1. **Build the tree.** After the first hire, `assign_report` is available. It requires an employed target, refuses the owner id, requires the manager to be the owner or an employed foreman, refuses a fatigued/injured/on-leave manager, and checks the manager's current direct-report count against the span before writing.
2. **Persist and validate.** `assignReport` upserts `{workerId, managerId}` into `workerSeams` and immediately runs `assertOrgHierarchy` on the candidate state. A duplicate owner id, self-management, unknown manager, non-foreman manager, over-span or cycle throws; the handler catches it and returns `HIERARCHY_INVALID` with the original state, so a bad edit is non-destructive.
3. **Healing rule.** `managerFor` returns the stored manager only while they are still an employed supervisor; otherwise it reports the owner. The raw seam is validated *before* healing, so a dangling or self-referential record is rejected rather than silently rewritten; a manager who left (row retained, `employed: false`) is intentionally healable.
4. **Read the tree.** `get_org_chart` prints the owner node plus every employed worker with its healed manager and sorted direct reports. `get_task_queue` and `get_delegation_status` both build `supervisors` from `delegationView`, which itself calls `orgChart`, so the three reads cannot disagree about the hierarchy.
5. **Promotion.** `promote_worker` flips a hand to `foreman` with no fee or skill gate; the hand keeps its wage. `canSupervise` starts accepting it immediately, so a second foreman is reachable without a second hire (important because total employed hands are capped at 10).
6. **Squad effect downstream.** `src/farmbench/engine/workforce.ts#squadIdForOperator` maps each bound operator to its real foreman squad (owner squad otherwise), and `src/farmbench/engine/scheduler/index.ts` deals shared slots with `orderSquadSlotClaims`, so multiple foremen get a rotating floor instead of one squad holding every slot.
7. **Recovery gap.** When a manager is unavailable, the refusal names `set_worker_schedule`. That tool's advertised schema contains only `worker_id` and `escalationContact`; `shiftHours`, `timeOffDays` and `housing` are declared by the handler but filtered out of the provider schema. An agent following the hint cannot restore the manager's availability without passing an unadvertised key.

## Defects and notes

- **LCF-22 (Medium): `MANAGER_EXHAUSTED` names a recovery tool that cannot change availability through its advertised schema.** Fix in `src/farmbench/tools/registry.ts#mutationToolArgKeys`/`src/farmbench/tools/input-schema-fallbacks.ts` by keeping the declared handler keys for `set_worker_schedule` (or add a REQUIRED_TOOL_ARGS entry naming `shiftHours`/`timeOffDays`), and make the refusal name the argument.
- **Positive:** span limits are enforced at both the mutation and the invariant; cycles, unknown managers and non-foreman supervisors are rejected without state change; promoted foremen are immediately valid managers; both status tools share `delegationView`.

## Residual risk

No hierarchy was built in a live run. The healed-manager rule was verified by reading `managerFor` and `assertOrgHierarchy`, not by executing a fired-foreman scenario.
