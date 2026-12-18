# Gate 6 - Observable and actionable

`STRUCTURE_STORM_DAMAGE`, incident alerts, `lowGeneratorReserveAlert`,
`waterSystemStatus` and structure observations must disclose cause, ids and
deadline in time.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `get_observation` (structures/machines/assets/power/incidents), `get_structure_status`, `get_infrastructure_status`, `get_power_status`, `manage_greenhouse action=status`, `get_herd_status`, `get_notices`. [source-verified] |
| Registration/availability predicate | Observe-domain reads are phase `*` (`observe.ts#observeToolEntries`, `observability.ts`); `get_structure_status`/`get_infrastructure_status` operations entries; `get_power_status` operations 80; `manage_greenhouse status` M/A/E. [source-verified] |
| Handler | `observe.ts#buildObservation`; `observe-views.ts` structure/machine/asset/power projections; `infrastructure.ts#infrastructureToolEntries`; `operations.ts#operationsToolEntries`; `greenhouse.ts#greenhouseToolEntries`. [source-verified] |
| Engine mutation | Read-only; emitting notices is the only write (`applyStructureWeatherDamage`, `applyFloodAssetExposure`, `applyYardTankLeak`, `advanceInfrastructureNight`, `advanceGreenhouseNight`). [source-verified] |
| Scheduler/Night caller | Notices raised in events/Night; observation rebuilt per round. [source-verified] |
| Persisted state | Notice records with stable ids; structure rows expose `id`, `condition`, `resaleValueCents`, `stormDamagePct` (clamped to 100-condition), `floodProtected`, `floodProtectedThroughDay*`, `cause`, and `enablingTool: repair_structure` only when condition <= 20 (`observe-views.ts` structure projection). Power row exposes `gridUp`, `cause`, `outageDaysRemaining`, `generatorFuelL`. [source-verified] |
| Observation/alert | `STRUCTURE_STORM_DAMAGE`: "`<eventId>` damaged N structure(s) and M infrastructure asset(s): Xc write-down; use repair_structure or repair_infrastructure_asset" - cause and tools, but counts, not ids, and no deadline. `FLOOD_ASSET_DAMAGE`: count + "use protect_flood_assets before the next night". `FUEL_TANK_LEAK`: leaked litres, condition, repair tool, posted cents. `INFRASTRUCTURE_FAILED`/`_INSPECTION_DUE`: asset id + tool. Incident alerts carry `remainingActions` and `deadlineDay`. `lowGeneratorReserveAlert` carries nights remaining and `enablingTool: refuel_generator`. `waterSystemStatus` exposes `failed`, `failedPumpAssetIds`, freeze fraction, heater state. [source-verified] |
| Recovery action | Every alert names a tool: `repair_structure`, `repair_infrastructure_asset`, `protect_flood_assets`, `respond_to_incident`, `refuel_generator`, `manage_greenhouse action=service`, `manage_livestock`. [source-verified] |
| Buyer/disposal gate | n/a (read-only) |
| Ledger/NAV settlement | n/a (read-only) |
| Exact source symbol | `src/farmbench/engine/power-system.ts#lowGeneratorReserveAlert`; `observe-views.ts` structure projection; `infrastructure-assets.ts#applyStructureWeatherDamage` notice; `water-operations.ts#waterSystemStatus`. [source-verified] |
| Evidence class | source-verified |

**Verdict: PARTIAL.**

The alert vocabulary is broad and every alert names an enabling tool. The
gaps are disclosure completeness, not silence:

- The storm notice names no structure/asset ids and carries no deadline; ids
  and cause appear only per-row in the structures view (F-12-06-adjacent).
- Structure rows expose `enablingTool` only at condition <= 20, so a
  structure damaged from 70 to 30 has no enabling hint even though it can no
  longer serve lay-up/housing at <= 20 (`STRUCTURE_FAILED_CONDITION_PCT`).
- `perimeter_fence` damage is observed as a row but no consequence follows
  it (F-12-05).
