# Gate 4 — Propagating

- **Verdict: Functional (source-verified).**
- **Evidence class:** source-verified.
- **Question:** does damage reach neighbouring fields, blocks, water/pumps, stored lots, herds, structures and shared capacity through real callers?

## Trace tuple

| Element | Detail |
|---|---|
| Public tool/action and schema | `get_field_status`, `get_herd_status`, `get_water_status`, `get_drainage_status`, `get_power_status`, `get_machinery_status`, `get_inventory`, `get_work_order_status`, `respond_to_incident`. |
| Registration / availability predicate | Read tools are always visible at `full` observability; incident response is registered in the events/incident group. |
| Handler | `tools/registry/observe.ts#observeToolEntries`; `tools/registry/infrastructure.ts#infrastructureToolEntries`; `tools/registry/work-orders.ts`; `tools/registry/events.ts#eventsToolEntries`. |
| Engine mutation | Per-field swath and microclimate computation; shared assets in `infrastructure-assets.ts`; shared water/power gates in `power-system.ts` and `water-operations.ts`; shared capacity via `workOrders` and `scheduler`. |
| Scheduler / Night caller | `agronomy.ts` per-field map; `events.ts` storm/infrastructure loop; `power-system.ts#advancePowerNight`; `automation-assets.ts#pausedAutomationAssetsForState`. |
| Persisted state | `fields[].hailIntensity` telemetry, `structures[].condition`, `infrastructure.assets[]`, `power.outageUntilDay`, `workOrders[]` (paused reasons), `inventory[]`, `herds[].heat/cold`, `state.events[]`. |
| Observation / alert | `drainage:blowout:*`, `soil:wfps:*`, `INFRASTRUCTURE_FAILED`, `STORM_GRID_OUTAGE`, `FLOOD_ASSET_DAMAGE`, `COMPOUND_EVENT_FACTOR`, `PM:asset` watch rows. |
| Recovery action | `repair_infrastructure_asset`, `repair_structure`, `repair_machine`, `refuel_generator`, `respond_to_incident`, `repair_tile`. |
| Buyer / disposal gate | Stored-lot quality and herd health feed sale/refusal gates (gate 8). |
| Ledger / NAV settlement | Repair/fire/flood postings via `postLedgerEntry`; `computeNav` reads persisted structures/machinery/inventory. |
| Exact source symbols | `weather.ts#fieldLocationFromId` (1631), `#hailSwathIntensity` (1651), `#hailDamageForField` (1703); `spatial/weather-field.ts#hailSwathForDay`, `#cellWeatherInputs`; `infrastructure-assets.ts#applyStructureWeatherDamage`, `#applyFloodAssetExposure`, `#advanceInfrastructureNight`, `#failedInfrastructureKinds`, `#pumpDependentOrdersGate`; `power-system.ts#reportStormGridOutage`, `#advancePowerNight`, `#powerAvailable`; `water-operations.ts#waterSystemStatus`; `automation-assets.ts#pausedAutomationAssetsForState`; `events.ts` storm-damage loop. |
| Evidence class | **source-verified**. |

## Propagation paths

| From | To | Caller | Verdict |
|---|---|---|---|
| Hail storm band | Neighbouring fields inside the swath, spared fields outside | each field resolves its own `hailSwathIntensity` against its id-derived centroid (or persisted `locationM`) inside the per-field agronomy loop | **Real**: band offset ±3,000 m, width ≥50 m, default 600 m, 0 outside |
| Per-field drainage | Shared ditch/culvert/entrance assets | `effectiveDrainageCoefficientMmPerDay` derates by `drainageAssetServiceFactor` from failed assets; `infrastructureFieldGate` blocks field work | **Real** |
| Failed pump / well | All pump-dependent irrigation orders and stock water | `pumpDependentOrdersGate`, `applyPumpDependentOrderExposure` (once per field per day), `waterSystemStatus` refuses stock water | **Real** |
| Grid outage | Automation, irrigation, dryers, wells; generator fuel burns nightly | `reportStormGridOutage` + `advancePowerNight`; `pausedAutomationAssetsForState`; exhaustion notice | **Real** |
| Flood | Field physical quality ×0.7, water quality ×0.5, `applyFloodAssetExposure` on structures, wfps/pond kill gates | `events.ts` night `applyFloodAssetExposure`; `agronomy.ts`; `crop-kill-gates.ts` | **Real** |
| Stored lots | Root frost exposure haircut; bin heating/smoke; shared bin fire risk | `applyRootFrostExposure` (night, `agronomy.ts:2409`); `advanceStoredCropQuality`; guide/gate callers | **Real** |
| Herds | Shared water-freeze fraction, heat intake factor, health drop | `livestock-tick.ts`, `livestock-husbandry.ts` | **Real** |
| Shared crew / machine capacity | Storm damage grounds machines; incidents consume crew shifts; work orders pause/recover | `applyMachineStormDamage`, `openIncident`, `workOrders` status | **Real** |

## Neighbour-spared proof

`weather.ts#hailSwathIntensity` returns 0 when the field centroid is outside the seeded band (offset up to ±3,000 m perpendicular, ±10,000 m along storm motion), and `agronomy.ts` applies `hailQualityFactor=1` for zero-swath fields while only the background share applies to fields outside the band. That is a direct per-field difference, not a farm-wide flag. **source-verified**.

## Caveat

The compound multiplier is farm-global (single active `compoundFactor` read), so a compound factor triggered by one hazard is not specific to the swath field; the per-field damage still differs because the per-field hazard factors differ. No cross-field contagion of pest inoculum via swath exists beyond shared `rotation*` history (field-local by design).

