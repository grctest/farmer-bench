# 01. Orientation

**Evidence class:** source-verified (no runtime probe).
**Probe parameters (not executed):** seed = run seed (engine fallback `'farmbench'`), `rulesetId` = `realism_v1`, opening scenario = default starting farm, horizon = 365 days / 1,460 ticks.

## Stage verdict

**Fully functional for discovery, with two observability gaps.** The four orientation tools are exported once each, phase `*`, provider-visible, and return the state an agent needs to decide whether to book a harvest. Two fields the persona needs are only on secondary reads (`get_field_microclimate`, `manage_work_windows`, `get_machinery_status` omits `rockTrap`).

## Evidence matrix

| Gate | Evidence | Source | Class |
|---|---|---|---|
| Exposed (`get_field_status`) | Single registry entry in `observabilityToolEntries`, order 1.5, `phase: '*'`, read-only; paginated 25/page; handler `observabilityToolEntries` | `src/farmbench/tools/registry/observability.ts:504` | source-verified |
| Exposed (`get_machinery_status`) | Single entry order 43, `phase: '*'`; returns machine condition, engine hours, `outOfService`, `hoursUntilService`, `odometerKm`, `combineSettings`, `calibration` rows, fuel/cold regime, lease, maintenance | `src/farmbench/tools/registry/machinery.ts:645` | source-verified |
| Exposed (`get_action_capacity`) | Single entry order 9, `phase: '*'`; returns window hours, crew/machine/truck counts, reserve hours, queue depth, paused-order predicted clear ticks | `src/farmbench/tools/registry/scheduler.ts:194` | source-verified |
| Exposed (`get_work_orders`) | Single entry order 3, `phase: '*'`, readOnly; paged work-order rows including `effectData` | `src/farmbench/tools/registry/observe.ts:507` | source-verified |
| Reachable | All four are `phase: '*'`, no `prerequisite`, no `available` predicate, not placeholders; admitted by `providerVisibleTools` and `availableToolsForState` | `src/farmbench/tools/registry.ts:1006`, `:1092` | source-verified |
| Crop maturity / trafficability | `get_field_status` rows carry `trafficable`, `trafficabilityReason`, per-stand `stage`, `projectedGrainProteinPct`, `stoneLoad`, `cropStand` summary; `predictedHarvestMoisture` via `predictedHarvestMoistureFor` on the harvest-ready branch | `src/farmbench/tools/registry/observability.ts:560-1240` | source-verified |
| Machine condition / delivery / settings | `get_machinery_status` publishes `condition`, `outOfService`, `readyTick`, `availableDay`/`availableYearIndex`, `delivered`, `combineSettings`, `calibration.overdueKinds`, `coldStartRiskPct`, `usableFuelL`, `lowFuelReserve` | `src/farmbench/tools/registry/machinery.ts:700-820` | source-verified |
| Operator qualification | `get_action_capacity` publishes `crew`, `schedulableCrew`, `bindableCrew`, and `ownerHoursForState`; scheduler reads publish `ownerStatus`; the concrete per-worker gates use `operatorQualifiedForOperation` and are enforced on activation/dispatch | `src/farmbench/tools/registry/scheduler.ts:194`; `src/farmbench/engine/scheduler/index.ts`; `src/farmbench/tools/registry-work-order-activation.ts:143` | source-verified |
| Work-window readiness | `get_field_microclimate` (order 1.9) and `manage_work_windows` publish `assessWorkWindow` smoke/lightning verdicts; `workWindowAlerts` feeds `buildObservation` | `src/farmbench/tools/registry/observability.ts:2548`, `src/farmbench/engine/work-windows.ts:189`, `:374` | source-verified |
| Gap: rock trap not observable | `get_machinery_status` row has no `rockTrap` field; `MachineState.rockTrap` exists but has no writer (see 04) | `src/farmbench/tools/registry/machinery.ts:700-820`, `src/farmbench/engine/state/land-state.ts:78` | source-verified |
| Gap: work window not on field read | `get_field_status` row omits the `assessWorkWindow` verdict; an agent must call `get_field_microclimate` or `manage_work_windows` separately | `src/farmbench/tools/registry/observability.ts:504-1240` | source-verified |

## Trace

- Registry: `TOOL_REGISTRY` sorts all `OrderedToolDefinition` groups; `exportToolSchemas` emits each provider-visible schema with `additionalProperties: false`; `normalizeToolArgKeys` mirrors snake_case aliases before `invokeTool`; `validateToolArgs` enforces the schema.
- Orientation tools are read-only: handlers return `{ state, code, data }` unchanged (no mutation), so there is nothing to settle in the ledger or invariants beyond the reads.
- Observations that compose on these reads: `get_field_status` field observation (including stand stage/quality), `get_machinery_status` machine seams, `get_action_capacity` capacity snapshot (`capacityResourcesForState`), and `get_work_orders` order rows.

## Status

- Exposed: yes
- Reachable: yes
- Observable: yes, with the two gaps above (C32-F5)
- Recoverable: n/a (reads)
- Settlement/durability: n/a (reads)
- **Outcome:** functionally complete for orientation; no blockers.
