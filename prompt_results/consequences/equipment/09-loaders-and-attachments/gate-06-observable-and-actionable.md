# Gate 6 — Observable and actionable

## Outcome

**Partially functional (source-verified).**

The common machinery/infrastructure notices exist with cause, ids and a valid
`enablingTool`. However, several loader-specific observations are missing or
non-actionable: no wrong-attachment/overload notice can be produced (the gate never
fires), no tip/rollover/safety-incident observation exists (`loaderHazardFires` unused),
`MACHINE_STORM_DAMAGE` and `SAFETY_INCIDENT` lack a mapped enabling tool, and
`IMPLEMENT_STRUCTURAL_BREAK` is not in `NOTICE_TOOL_BY_CODE` (it carries an inline
`enablingTool`).

## Earliest actionable observations (source-verified)

| Situation | Notice code | Severity | Enabling tool | Source |
|---|---|---|---|---|
| Loader breaks down mid-order | `MACHINE_BREAKDOWN` | high | `repair_machine` | `machinery-system.ts`; `observe-alerts.ts` map |
| Loader grounded (cond < 40) | `MACHINE_GROUNDED` | high | `repair_machine` | `machinery-system.ts` |
| Tank at/below 5 L reserve | `FUEL_RESERVE_LOW` | medium | `refuel` | `machinery-system.ts#applyFuelReserveNotices`; `observe.ts` fuel readout |
| Summer diesel in freezing weather | `FUEL_GELLING_RISK` | medium | `refuel` | `machinery-system.ts#applyFuelColdNotice` |
| Cold-soak exposure | `MACHINE_COLD_EXPOSURE` | medium | `lay_up_machine` | `machinery-system.ts#applyMachineColdExposure` |
| Routine service due | `SERVICE_DUE` | medium | `schedule_maintenance` | `machinery-system.ts#runScheduledMaintenance` |
| Machine fire | `MACHINE_FIRE` | high | `repair_machine` | `machinery-system.ts#settleMachineFireLoss` |
| Machine spill | `MACHINE_SPILL` | (inline `enablingTool: get_machinery_status`) | `get_machinery_status` | `machinery-system.ts#settleMachineSpills` |
| Uncontained reportable spill | `MACHINE_SPILL_UNREPORTED` | (inline `get_machinery_status`) | `get_machinery_status` | `settleMachineSpills` |
| Infrastructure inspection due | `INFRASTRUCTURE_INSPECTION_DUE` | (inline) | `inspect_infrastructure_asset` | `advanceInfrastructureNight` |
| Infrastructure failed | `INFRASTRUCTURE_FAILED` + kind code | high | `repair_infrastructure_asset` | `advanceInfrastructureNight` |
| Storm damage to structure/asset | `STRUCTURE_STORM_DAMAGE` | medium | `repair_structure` / `repair_infrastructure_asset` | `applyStructureWeatherDamage` |
| Flood asset damage | `FLOOD_ASSET_DAMAGE` | high | `protect_flood_assets` | `applyFloodAssetExposure` |
| Drainage runoff persisted | `DRAINAGE_RUNOFF_PERSISTED` | (inline) | `repair_infrastructure_asset` | `stampDrainageRunoff` |
| Spill containment/cleanup deferred | `SPILL_CONTAIN_DEFERRED` / `SPILL_CLEANUP_DEFERRED` | high | `contain_spill` / `clean_implement` | `settleMachineSpills` |

## Missing / weak observations (source-verified)

1. **No wrong-attachment / overload alert or refusal is surfaced by `start_work_order`
   or `activate_work_order`** for the loader construct path, because `subTask` is absent.
   `WRONG_ATTACHMENT` / `LOADER_OVERLOAD` are returned only by `configure_machine`
   (`checkMachineConfigure`). There is no notice code with those names in
   `observe-alerts.ts`. (F-01)
2. **No tip/rollover/safety-incident observation exists.** `SAFETY_INCIDENT` is emitted
   only from `state.safety.incidents > 0` in `machinery-system.ts`, but nothing increments
   `safety.incidents` on the loader path. `loaderTipHazardPct` is returned only as data.
   (F-03)
3. **`MACHINE_STORM_DAMAGE` has no mapped `enablingTool`** in `observe-alerts.ts`
   (`NOTICE_TOOL_BY_CODE` has no entry; the notice body does not set one), so a storm-hit
   loader is observable but not actionable through the alert payload.
4. **`IMPLEMENT_STRUCTURAL_BREAK` is not in `NOTICE_TOOL_BY_CODE`**; the notice itself
   sets `enablingTool: 'repair_machine'`, so it is actionable only if the consumer reads
   the notice field.
5. **Construct completion notice does not disclose that a same-year re-construct was a
   no-op** (no notice at all); the worked machine and fuel/wear were still consumed.
   (F-12)

## Enabling-tool resolution

All referenced names (`repair_machine`, `schedule_maintenance`, `refuel`,
`lay_up_machine`, `unlay_machine`, `configure_machine`, `repair_infrastructure_asset`,
`inspect_infrastructure_asset`, `repair_structure`, `protect_flood_assets`,
`get_machinery_status`, `get_drainage_status`, `repair_tile`, `train_worker`,
`buy_machine`, `sell_machine`) resolve to registered tool names
(`rg "name: '<tool>'" src/farmbench/tools/` → 1 each). `mappedNoticeTool` validates
against the live registry (`validateRegisteredToolReference`).

## Gate verdict

- Core machinery/infrastructure alerts with cause/ids/enabling tool: **yes**
  (source-verified).
- Loader wrong-attachment, overload, tip/rollover/safety alerts and `MACHINE_STORM_DAMAGE`
  enabling tool: **no** (source-verified gaps).
- Evidence class: **source-verified**; runtime not re-probed.

