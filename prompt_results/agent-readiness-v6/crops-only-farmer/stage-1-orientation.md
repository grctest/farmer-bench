# Stage 1 — Orientation

**Scope:** `get_field_status`, `get_crop_guide`, `get_observation`, soil/weather views and
`get_action_capacity`; can the agent see trafficability, growth stage, pending inputs,
work-order resume conditions and the next enabling tool?

**Frame:** seed not executed (no probe); `realism_v1` ruleset, `standard` difficulty, 40-ac
opening field with two zones + `gridRef` (CRO-03), 365-day horizon.

## Evidence matrix

| Capability | Public tool/action & schema | Registration & availability | Handler | Engine / state read | Persisted state + invariants | Observation / alert | Ledger / NAV | Exact symbols | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Whole-farm orientation | `get_observation`; generated schema (`fallbackArgKeysFor`) | `observeToolEntries` order 0, phase `*`, domain `observe`; `availableToolsForState` admits all (`isAgentAdmitted`) | inline `invoke` → `buildObservation` | sums fields, alerts, cashFlow, pendingInputs, queued/paused work orders | read-only; no mutation | top-level `fields`, `alerts`, `deadlines`, `cashFlow`, `pendingInputs` | none (read-only) | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/tools/registry/observe.ts#observeToolEntries` | source-verified |
| Field detail | `get_field_status`; schema adds `fieldId`, `field_ids`, `include_zones`, cursor/limit | `observabilityToolEntries` order 1.5, phase `*`; paging limit ≤ 25 | `getFieldStatus` | reads field, zone, stand, soil, water budget, crop guide | read-only | `trafficable`, `soilWaterMm`, per-zone rows, `prescriptionsPending`, predicted 7-day harvest moisture, `weedRisk`, `enablingTool` hints | none | `src/farmbench/tools/registry/observability.ts#getFieldStatus`; `predictedHarvestMoistureFor` (`w3-read-tools.ts`) | source-verified |
| Crop guide | `get_crop_guide` (`crop`/`crop_id`) | `observabilityToolEntries` order 7.5, phase `*` | inline | catalog crop definition: windows, seed rates, harvest horizon, contract fallback | read-only | publishes `sign_forward_contract` hint — **dead id, see CRO-08** | none | `observability.ts` `get_crop_guide` | source-verified |
| Soil view | `get_soil_report` | `observeToolEntries`, phase `*`, read-only | inline | soil nutrients, pH, OM, compaction, tests | read-only | soil state + latest soil test | none | `src/farmbench/tools/registry/observe.ts` | source-verified |
| Weather / microclimate | `get_weather_forecast` (7 days), `get_field_microclimate` | `observeToolEntries` / `observabilityToolEntries`, phase `*` | inline | daily weather / field profile | read-only | forecast bands, weather fields | none | `observe.ts`, `observability.ts` | source-verified |
| Scheduler capacity | `get_action_capacity` | `schedulerToolEntries` order 9, phase `*` | inline | `capacityResourcesForState`, `phaseCapacity`, `resolveOverheadReserveHours` | read-only | window, crew/machine/truck slots, reserve, owner hours, paused order `predictedClearTick` | none | `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`; `capacity.ts` | source-verified |
| Pending inputs | read via `get_observation` | built into observation | `buildObservation` | filters `state.scheduled` `input_delivery` | read-only | `pendingInputs` | none | `src/farmbench/engine/observe.ts:467` | source-verified |
| Work-order visibility | `get_work_orders` (paged) | `observeToolEntries`, phase `*` | inline paged | `state.workOrders` incl. status, `pausedReason`, `resumeConditions` | read-only | `get_action_capacity.pausedOrders[].predictedClearTick` | none | `observe.ts:507`; `scheduler.ts:194` | source-verified |

## Trace

1. **Exposed.** Each tool has exactly one registry entry, phase `*`, domain `observe` or
   `scheduler`. `exportToolSchemas` emits one schema per provider-visible tool; fallback keys
   include `fieldId`, `field_id`, `field_ids`, `crop`, `crop_id`, `include_zones`,
   `cursor`, `limit`. No placeholder or shadow registration was found.
2. **Reachable.** None of these tools carries an `available` predicate or a `prerequisite`
   domain gate (`availableToolsForState`). A fresh crops-only farm can call them from any phase
   with no cash, inventory or certification prerequisite.
3. **Executed.** Handlers read state only; `get_action_capacity` derives resources from
   persisted fleet and payroll (`capacityResourcesForState`) and reports the same reserve the
   scheduler books. No caller value changes capacity.
4. **Effective.** The reads expose the variables the persona needs: trafficability
   (`field.trafficable`), stand stage (field and zone), pending inputs, paused/queued work
   orders with predicted clear tick, soil water/nutrients, and enabling tool hints.
5. **Observable and recoverable.** Rejection paths return structured codes
   (`UNKNOWN_ID` when requested field ids do not resolve); `get_field_status` returns
   `prescriptionsPending` only for zones covered by an unexpired precision test.
6. **Settled and durable.** Read-only; no ledger or NAV postings.
7. **Repeatable.** `get_crop_guide` publishes the catalog planting windows and harvest
   horizon so the agent can plan a second season.

**Defects visible at this stage:** the crop-contract hint `sign_forward_contract` is not a
registered tool (`CRO-08`); the 7-day moisture forecast omits `state.climate` (`CRO-09`).
`get_action_capacity` correctly surfaces paused orders and predicted clear ticks.

**Stage verdict:** exposed and reachable; observation is materially complete, with the two
visibility defects above. Evidence class: `source-verified`; no runtime probe.
