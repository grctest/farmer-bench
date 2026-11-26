# Stage 1 — Identity, role string, and how the agent inhabits the owner

Verdict: **Partially functional**. `W-owner` is the stable synthetic root of the org chart and role string `owner` is exact, and the standard opening has no hired worker. But the owner is **not** a `WorkerState` and is therefore not evaluated by `workerAvailable`; owner labour is unpriced by omission, not through the advertised constant.

## Evidence matrix

| Trace element | Current reality (source-verified) | Exact source symbol | Class |
|---|---|---|---|
| Public tool/action + schema | No "become owner" tool; owner is implicit. `get_org_chart` (schema: generated fallback `{action}`) and `get_owner_status` (generated fallback keys) report identity/status. | `tools/registry/delegation.ts:88-101` (`get_org_chart`); `tools/registry/observe.ts:1326-1342` (`get_owner_status`); `tools/input-schema-fallbacks.json` entries | source-verified |
| Registration / availability | `get_org_chart` phase `*`, always available; `get_owner_status` phase `*`, always available. `TOOL_REGISTRY` asserts unique names at construction. | `tools/registry.ts:380`, `:432-441`, `:498-517` | source-verified |
| Handler | `orgChart(state)` emits one synthetic owner node with `workerId: ORG_OWNER_ID`, `role: 'owner'`, `managerId: ORG_OWNER_ID`. `get_owner_status` → `ownerStatusPayload`. | `engine/delegation.ts:91-112`; `engine/wellbeing-system.ts:433-491` | source-verified |
| Engine mutation | None for identity; opening state stores `extendedSystems.wellbeing` only — no `labour`, no owner `WorkerState`. | `engine/scenario.ts:514-523` | source-verified |
| Scheduler/Night caller | Owner is a string operator id, bound directly by scheduler; no worker record is consulted for the owner. | `engine/scheduler/index.ts:475-481`, `:183-196` | source-verified |
| Persisted state + invariants | Owner identity is not persisted as a worker; `assertOrgHierarchy` skips the synthetic owner node; `assertOwnerWorkState` validates only injury/exposure seams. | `engine/delegation.ts:129-158`; `engine/state/invariants-extra.ts:483-484`, `:556-607` | source-verified |
| Observation / alert | `get_owner_status`/`get_wellbeing_status` publish real status; `buildObservation` owner view is gated on injury/lifecycle seam presence (see stage 11). | `tools/registry/observe.ts:1207-1224`, `:1326-1342`; `engine/observe.ts:1846-1880` | source-verified |
| Ledger / NAV settlement | No wage posted for owner because owner is absent from `state.labour.workers`; owner labour cost constant has no caller. | `engine/labor-system.ts:708-886`; `engine/labor.ts:200-201` | source-verified |

## Full trace and gate assessment

- **Exposed** — pass. One synthetic owner node, no duplicate registration; provider-visible.
- **Reachable** — pass. Opening state is an owner-only farm (`labour === undefined`); owner is always the operator id `W-owner`.
- **Executed** — partial. Owner work executes through scheduler binding of the string id; there is no owner worker record to execute `workerAvailable`.
- **Effective** — partial. `role: 'owner'` and `ORG_OWNER_ID` are stable; `workerAvailable` (`engine/labor.ts:191-198`) is called only on `state.labour.workers` at `engine/scheduler/index.ts:262` and `:1172`, never on the owner. The prompt's "owner present in WorkerState with the owner band, workerAvailable treats it as a live resource" is **not** implemented.
- **Observable / recoverable** — partial. Status tools work; `buildObservation` omits the owner on a healthy opening farm.
- **Settled / durable** — pass for "no wage"; the advertised `OWNER_LABOR_COST_CENTS_PER_HOUR = 0` (`engine/labor.ts:201`) and `ownerLaborCostCents`/`ownerWorkOutcome` (`:212`, `:223`) are exported only through public barrels (`public/engine.ts:655,672,676`) with no live engine/tool caller.
- **Repeatable / economical** — not probed. Structural zero-wage path is source-verified; no fixed-seed run was executed.

Findings: **FO-01** (Critical, W-owner id collision via hire), **FO-03** (High, dead owner-outcome/labour helpers), **FO-05** (Medium, observation gap).
