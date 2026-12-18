# Stage 1 — Orientation

**Run record.** seed = not run (source-only; no dispatcher probe authorized) · rulesetId = `realism_v1` · opening scenario = `standard` · horizon = 365 days (1,460 ticks). All claims below are **source-verified** unless labelled otherwise.

**Stage verdict: Fully functional.** The four orientation reads are singly registered, phase `'*'`, provider-visible, and disclose crop maturity, trafficability, machine condition/delivery/settings/operator and work-window readiness before booking.

## Evidence matrix

| Gate | Status | Evidence (exact symbol) | Evidence class |
| --- | --- | --- | --- |
| Exposed | Pass | `get_field_status` at `src/farmbench/tools/registry/observability.ts#498` (phase `'*'`); `get_machinery_status` at `src/farmbench/tools/registry/machinery.ts#638`; `get_action_capacity` at `src/farmbench/tools/registry/scheduler.ts#194`; `get_work_orders` at `src/farmbench/tools/registry/observe.ts#450`. One registration each; no duplicate names in `TOOL_REGISTRY` (`tools/registry.ts`). | source-verified |
| Reachable | Pass | All four are read tools with no enabling prerequisite; phase `'*'` so available in every window. `availableToolsForState` (`tools/registry.ts`) gates mutations, not these reads. | source-verified |
| Executed | Pass | Dispatcher `invokeTool` (`runner/dispatcher.ts`) routes each `name` to its `invoke`; `validateToolArgs` (`runner/tool-validation.ts#252`) checks the closed schema and ignores caller attestations (`CALLER_ATTESTATION_ARG_KEYS`). | source-verified |
| Effective | Pass | Reads derive truth from state: `stoneLoad`, `trafficable`, `cropStand`/maturity via `get_field_status`; condition, `readyTick`, `outOfService`, `grounded`, `combineSettings`, `coldStartRiskPct`, `repairResumeWorkOrderIds` via `get_machinery_status` (`registry/machinery.ts#700-769`); work-window assessment via `assessWorkWindow` (`engine/work-windows.ts#189`). | source-verified |
| Observable/recoverable | Pass | `get_machinery_status` emits `enablingTool` hints (`repair_machine`, `refuel`, `unlay_machine`) and `setupHint`; `get_work_orders` shows proposal/queued state and `activate_work_order` hints (`lat.md/tool-plumbing.md` §Work-order variants). | source-verified |
| Settled/durable | N/A | Read-only stage; no mutation. | source-verified |
| Repeatable/economical | Pass | Reads are idempotent and cost-free. | source-verified |

## Complete trace

- **Public tool / action + schema.** `get_field_status` (observability.ts#498), `get_machinery_status` (machinery.ts#638), `get_action_capacity` (scheduler.ts#194), `get_work_orders` (observe.ts#450). `get_machinery_status` is a phase `'*'` read whose payload includes persisted combine setup (`combineSettings: machine.combineSettings ?? null`, machinery.ts#710) and `coldStartRiskPct` (machinery.ts#751-759).
- **Registration / availability predicate.** Single registry entry per tool; phase `'*'`; `providerVisibleTools` / `exportToolSchemas` (`tools/registry.ts`) expose them to providers in all four phases.
- **Handler.** Each tool's `invoke` builds a read view from `FarmState` (e.g. `registry/machinery.ts#700+`, `registry/observability.ts#2395`, `registry/observability.ts#2831`).
- **Engine mutation.** None (reads only). `assessWorkWindow` uses cached `extendedSystems.workWindow.today` seeded by `workWeatherContext`.
- **Scheduler / Night caller.** `get_action_capacity` reads capacity through `engine/scheduler/capacity.ts` (`machineGrounded` filter at capacity.ts#151, #231, #424); `get_work_orders` reads the scheduler order list.
- **Persisted state / invariants.** Reads reflect `state.fields[].stoneLoad`/`trafficable`/`cropStand`, `state.machinery.machines[]`, `state.workOrders[]`; combine settings invariants at `engine/state/invariants-foundation.ts#345-362`.
- **Observation / alert.** Field trafficability, work windows and advisories surface through `get_field_status` and `get_work_orders`; `workWindowAlerts` (`engine/work-windows.ts#374`) emits smoke/lighting notices with `enablingTool: 'manage_work_windows'`.
- **Ledger / NAV settlement.** None for reads.
- **Exact source symbols.** `observabilityToolEntries` / `get_field_status`, `getMachineryStatus`, `getActionCapacity`, `observeToolEntries` / `get_work_orders`, `assessWorkWindow`, `machineGrounded`, `assertStateInvariants`.

**Not re-probed.** No dispatcher call was issued; availability is derived from static registry/phase evidence, not from an observed provider turn (runtime-probed: none).
