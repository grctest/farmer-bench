# Stage 1 — Identity, role string and how the agent reaches the role

**Gates assessed:** Exposed, Reachable, Effective. **Result: Pass.** Evidence class: **source-verified**.

## Evidence matrix

| Check | Evidence (file:symbol) | Class |
|---|---|---|
| Role string is exactly `foreman` | `engine/labour-management.ts#WorkerRole` :123-128; `tools/registry/labor.ts#laborToolEntries` `hire_worker` role enum :342-349 | source-verified |
| Direct hire mutates `WorkerState.role` | `hire_worker` handler :321-..., `engine/labour-management.ts#hireWorker` :22-27; wage band `ROLE_WAGE_BAND.foreman = 'machinery'` :133-139 | source-verified |
| Promotion mutates the same field | `tools/registry/labor.ts#promote_worker` :760-812 (`:789-793` sets `role:'foreman'`, `:782-788` rejects re-promotion) | source-verified |
| Owner stays root | `engine/delegation.ts#orgChart` :108-127 emits `W-owner` node first; `ORG_OWNER_ID = 'W-owner'` :30 | source-verified |
| Foreman is distinct non-owner node | `canSupervise` :57-65 requires an employed worker with `role === 'foreman'`; `assertOrgHierarchy` :145-152 rejects any employed worker with the owner id | source-verified |
| Owner supervision never assignable | `assignReport` :234-238 rejects `workerId === ORG_OWNER_ID` with `INVALID_REPORT`; `set_autonomy_policy` requires an employed foreman (`worker-performance.ts:208-214`) | source-verified |
| Cannot promote to owner / fire into nonexistent state | no tool writes `role:'owner'`; `hire_worker` rejects reserved owner id (`labor.ts:325-331`); `fire_worker` only flips `employed:false` and preserves final pay (`labor.ts:1048-1111`) | source-verified |
| Span bound recorded on taking reports | `FOREMAN_SPAN_OF_CONTROL = 5` (`delegation.ts:38`), consumed by `spanFor` :88-91 and `assignReport` :245-251 (`SPAN_EXCEEDED`) | source-verified |
| Live working capacity | `engine/labor.ts#workerAvailable` :499-510; `engine/scheduler/capacity.ts#capacityResourcesForState` :343-408 counts `1 + employed` (:389) | source-verified |

## Complete trace

- **Public tool/action + schema:** `hire_worker` (order 47, domain labor, phase M/A/E, `available: externalLaborAllowed`); `promote_worker` (order 47.1, domain labor, M/A/E, no state gate). `workerId`/`worker_id` aliases admitted via `tools/registry-types.ts#stringArgAny` and the generated validation schema.
- **Registration/availability:** both entries appear once in `laborToolEntries`; `tools/registry.ts:133-194` spreads the array once; `TOOL_REGISTRY` throws on duplicate names (:908-917); `providerVisibleTools` filters placeholders (:968-970); `availableToolsForState` applies `available` and phase (:1054-1088).
- **Handler:** `hire_worker` validates role, skill, wage band, certs (`labor.ts:342-514`); `promote_worker` mutates `role` to `foreman` and returns `canSupervise:true` with enabling tool `assign_report`.
- **Engine mutation:** `state.labour.workers[].role` / appended `WorkerState`.
- **Scheduler/Night caller:** none at hire time; the new role is consumed by `canSupervise` at dispatch and by the Night `advanceDelegationNight` path.
- **Persisted state/invariants:** `WorkerState.role` in `state.labour`; `assertOrgHierarchy` runs through `assertStateInvariants` → `assertDelegationState` (`state/invariants.ts:149`, `state/invariants-extra.ts:681`).
- **Observation/alert:** `get_org_chart` (`delegation tool :120-131`) emits role and directReports; `crewReadiness` publishes `spanUsed`/`spanLimit` (`observe-views.ts:4747-4749`).
- **Ledger/NAV:** hiring cost at hire; wage accrual begins the first worked day (`labor.ts#updateWorkerDay` :178-199). No cash mint in promotion.
- **Exact source symbols:** `ORG_OWNER_ID`, `FOREMAN_SPAN_OF_CONTROL`, `orgChart`, `assertOrgHierarchy`, `canSupervise`, `hireWorker`, `promote_worker`, `WorkerRole`, `ROLE_WAGE_BAND`, `workerAvailable`.
- **Evidence class:** source-verified.

## Assessment

All applicable gates pass. The role is exactly `foreman`, both entry paths mutate real worker state, the owner node is synthetic and unassignable, and the span-5 bound is live. No runtime claim made; no finding recorded for this stage.
