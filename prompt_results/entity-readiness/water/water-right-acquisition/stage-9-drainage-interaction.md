# Stage 9 — Drainage interaction

Scope: drainage helpers act on the same field water pool the right irrigates, so
over-irrigation and blocked drainage compound.

## Evidence matrix

| Check | Exact source | Live caller | Evidence | Pass |
|---|---|---|---|---|
| `tileDrainageForSoilWater` | `tile-drainage.ts` | `agronomy-field-weather.ts:306`, `tile-drainage.ts:909` | source-verified | yes |
| `drainedWaterloggingFactor` | `tile-drainage.ts` (relief share from effective coefficient) | `spatial-nutrients-spray-health.ts`, `validity/metamorphic`, `agronomy.ts` | source-verified | yes |
| `drainageTrafficabilityGain` | `tile-drainage.ts` | `tile-drainage.ts:363/502/922` | source-verified | yes |
| `effectiveDrainageCoefficientMmPerDay` | `tile-drainage.ts`: `design × condition × blowout(0.15) × outlet(0.25) × control × assetService` | feasibility/observability/infrastructure/agronomy-field-weather | source-verified | yes |
| Blowout ×0.15 | `field.tileBlowout ? 0.15 : 1` | above | source-verified | yes |
| Blocked outlet ×0.25 | `field.outletBlocked ? 0.25 : 1` | above | source-verified | yes |
| `setDrainageOutlet` | `water-operations.ts#setDrainageOutlet` | `manage_water_ops` action `outlet` | source-verified | yes |
| `setOutletBlocked` | `tile-drainage.ts#setOutletBlocked` (line 252) | `water-operations.ts#setDrainageBlocked` → `manage_water_ops` action `block/unblock` | source-verified | yes |
| Same soil-water pool | `updateSoilWithFlux` (`soil.ts`) is the sole writer; irrigation adds `effectiveMm`, drainage removes `tileDrainageMm` | `agronomy-field-weather.ts` | source-verified | yes |

## Full trace

- **Exposed:** `manage_water_ops` (water-operations.ts 105.1, `M/A/E`) with actions
  `outlet`, `block`, `unblock`, `status`; `install_tile` / `repair_tile` /
  `get_drainage_status` live in `tools/registry/infrastructure.ts#infrastructureToolEntries`
  (outside this entity but the installation prerequisite).
- **Reachable:** `setDrainageBlocked` requires an installed `field.drainage`
  (`NOT_FOUND` → `enablingTool: install_tile`); `setDrainageOutlet` validates
  `free|controlled`.
- **Executed:** `setDrainageOutlet` writes `field.drainage.outletControl` and `outletSetDay`;
  `setOutletBlocked` writes `outletBlocked`; both persist on the field. At each agronomy
  tick `tileDrainageForSoilWater` removes `dailyTileDrainageMm` from the same
  `soil.waterMm` that `applyIrrigateCompletion` adds to, after subtracting precipitation.
- **Effective:** a clogged/blocked outlet reduces effective coefficient to 25% (and a
  blowout to 15%), so water the right added stays above field capacity → the next
  `checkIrrigationFeasibility` returns `SOIL_SATURATED` and `waterStress` suffers.
  Over-irrigation and blocked drainage therefore compound, not cancel: irrigation adds
  `effectiveMm`, drainage removes at the derated coefficient, and the surplus is
  retained.
- **Observable/recoverable:** `get_drainage_status`, `get_field_status` (effective
  coefficient), `get_water_status` (`wellCapacityMmAtAcres` / `pumpedTodayMm`), and the
  `irrigation_overapplication` notice expose the interaction; `block/unblock` return the
  opposite action as `enablingTool`.
- **Settled/durable:** drainage state and `trafficabilityGain` persist; `updateSoilWithFlux`
  is the single writer (docs confirm).
- **Repeatable/economical:** a blocked outlet persists until unblocked; `repair_tile`
  clears a blowout (in infrastructure registry, not `repair_tile_blowout`). No ledger
  cash on block/unblock.

## Outcome

Drainage and irrigation act on the same persisted soil-water state at the shared
coefficient authority. Source-verified; runtime not re-probed.
