# Stage 9 — Drainage interaction

Verdict: **Fully functional** [source-verified]. Tile drainage, blocked outlets and blowouts change the *same* field soil-water state the right irrigates, so over-irrigation and blocked drainage compound rather than cancel.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `manage_water_ops action:outlet/block/unblock` (`tools/registry/water-operations.ts:281-345`), `get_drainage_status`, `repair_tile` (`tools/registry/infrastructure.ts`). |
| Reachable | Pass | `setDrainageOutlet`/`setDrainageBlocked` require a real field and drainage seam; `repair_tile` requires failed/blown tile. |
| Executed | Pass | `agronomy-field-weather.ts:305-326` calls `controlledDrainageRetention` + `tileDrainageForSoilWater` + `updateSoilWithFlux` each tick. |
| Effective | Pass | `updateSoilWithFlux` is the sole writer of drainage to soil water; blowout ×0.15 and blocked outlet ×0.25 derate capacity. |
| Observable/recoverable | Pass | `DRAINAGE_NIGHT` notice, `get_drainage_status`, `manage_water_ops status` outlets list. |
| Settled/durable | Pass | Soil water persists; enclosed bounds checked in state invariants; repair clears failure. |
| Repeatable/economical | Pass (static) | Notices idempotent once per field-night; no double drainage charge. |

## Complete trace

- **Public tools/actions & schema**: `manage_water_ops` actions `outlet` (`mode: free|controlled`), `block`, `unblock` (action enum at `tools/registry/water-operations.ts:34-44,54`); `repair_tile`; `get_drainage_status`; `install_tile`.
- **Handler**: `outlet` → `setDrainageOutlet`, `block/unblock` → `setDrainageBlocked` plus the pure `setOutletBlocked` seam (`tile-drainage.ts:171-177`) applied to `field.drainage`.
- **Engine mutation**: `effectiveDrainageCoefficientMmPerDay` (`tile-drainage.ts:185-203`) = design coefficient × condition × (blowout ? 0.15 : 1) × (outletBlocked ? 0.25 : 1) × controlled-outlet factor × infrastructure service derate. `tileDrainageForSoilWater` (`:230-246`) drains the surplus above `fieldCapacity × (1 - retention)`. `controlledDrainageRetention` (`water-operations.ts:794-807`) holds up to 0.6 for controlled outlets.
- **Scheduler/Night caller**: `agronomy-field-weather.ts#settleFieldWeatherAndSoil` (`:305-326`) computes `tileDrainageMm` with `hours: 6` and passes it to `soil.ts#updateSoilWithFlux`; emits `DRAINAGE_NIGHT` once per field-night at `:330-348`.
- **Persisted state/invariants**: `field.drainage.tileInstalled/tileCondition/tileBlowout/outletBlocked/outletControl/outletSetDay/assetServiceFactor`; soil water bounded by `fieldCapacityMm`.
- **Observation/alert**: `get_drainage_status` (tile condition, effective capacity, blowout odds), `manage_water_ops status` outlets; blowout alert `drainage:blowout:<field>` in `observe-alerts.ts:1241-1248` naming `repair_tile`.
- **Ledger/NAV settlement**: `repair_tile` posts repair cost; drainage itself changes yield via `drainedWaterloggingFactor` (`tile-drainage.ts:294`) and `drainageTrafficabilityGain` (`:369`), with blowout/blocked outlets cutting the gain (`:415`).
- **Exact symbols**: `tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`, `#tileDrainageForSoilWater`, `#drainedWaterloggingFactor`, `#drainageTrafficabilityGain`, `#setOutletBlocked`, `#dailyTileDrainageMm`; `water-operations.ts#controlledDrainageRetention`; `soil.ts#updateSoilWithFlux`.
- **Evidence class**: source-verified.

## Notes

- An irrigated field at field capacity plus a blocked outlet keeps `tileDrainageForSoilWater` low while `applyIrrigateCompletion` charges full volume/energy and wastes the retained excess (`IRRIGATION_OVERAPPLICATION` notice at `water-rights.ts:2013-2029`). The two mechanics compound as claimed.
- Per `land-water.md:47`, `yardRunoffRouting` is dormant on the standard Night path (hardcoded `contained: true`); unaffected by this entity.
