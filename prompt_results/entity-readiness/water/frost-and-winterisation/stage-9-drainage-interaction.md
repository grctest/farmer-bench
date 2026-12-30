# Stage 9 — Drainage interaction

## Scope

`tileDrainageForSoilWater`, `drainedWaterloggingFactor`,
`drainageTrafficabilityGain`, `effectiveDrainageCoefficientMmPerDay`
(blowout ×0.15, blocked outlet ×0.25) and `setDrainageOutlet` must change the
same field water state the right irrigates, so over-irrigation and blocked
drainage compound rather than cancel.

## Trace

- **Capacity model:** `effectiveDrainageCoefficientMmPerDay`
  (`tile-drainage.ts:266`) = `design × condition × blowout(0.15) ×
  outlet(0.25) × controlledOutletFactor × assetServiceFactor`, zero if no tile.
- **Drainage daily flux:** `dailyTileDrainageMm` caps by that coefficient;
  `tileDrainageForSoilWater` (`tile-drainage.ts:311`) computes surplus above
  `fieldCapacity × (1 − retention)` and applies it. This is the single writer of
  tile drainage into `soil.waterMm` through `soil.ts#updateSoilWithFlux`
  (`agronomy-field-weather.ts` calls it each tick).
- **Same state as irrigation:** `applyIrrigateCompletion` writes
  `field.soil.waterMm = min(fieldCapacity, soil + effectiveMm)`; the tick then
  drains the surplus via `tileDrainageForSoilWater`. Over-irrigation raises
  `waterMm`; a blocked outlet (×0.25) keeps it, so the two compound and
  waterlogging/yield quality (`drainedWaterloggingFactor` at `agronomy.ts:1858`)
  and trafficability (`drainageTrafficabilityGain`, `tile-drainage.ts:450`) both
  worsen.
- **Outlet controls:** `setDrainageOutlet` (`water-operations.ts:748`, reached via
  `manage_water_ops action:outlet`) writes `field.drainage.outletControl` /
  `outletSetDay`; `setDrainageBlocked` (action `block`/`unblock`) writes
  `outletBlocked` through `tile-drainage.ts#setOutletBlocked` (line 252). Both
  change `effectiveDrainageCoefficientMmPerDay` on the next tick.
- **Controlled drainage:** `controlledDrainageRetention` reduces drainage in the
  dry phase and is applied in the field-weather settlement.
- **Blowout:** a tile blowout sets `tileBlowout = true` (×0.15) via the
  `applyTileBlowout` path; `repair_tile` repairs it (LW tool note).

## Evidence matrix

| Check | Evidence | Result |
|---|---|---|
| Blowout ×0.15, blocked ×0.25 | `effectiveDrainageCoefficientMmPerDay` | pass |
| `tileDrainageForSoilWater` writes `soil.waterMm` | `agronomy-field-weather.ts` → `updateSoilWithFlux` | pass |
| `drainedWaterloggingFactor` reaches yield quality | `agronomy.ts:1858` | pass |
| `drainageTrafficabilityGain` reachable | `tile-drainage.ts` / trafficability settlement | pass |
| `setDrainageOutlet` persists | `water-operations.ts:748` + `manage_water_ops action:outlet` | pass |
| Same water state as irrigation | `field.soil.waterMm` in both paths | pass |
| Compound failure visible | waterlogging factor + trafficability readouts | pass |

## Status

Evidence class: `source-verified`. Outcome: functional.

