# Stage 3 - Operation

Trace `manage_water_ops action=outlet|block|unblock` and the live agronomy soil-water path; verify controlled-drainage retention, actual drainage, trafficability, and Night effects rather than stored settings alone.

Verdict: **Functional** (source-verified) with an over-retention arithmetic note.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `manage_water_ops` registered once (`water-operations.ts:89-...`), domain `water`, action `manage_water`, phase M/A/E, schema enum `outlet/block/unblock/...` (`water-operations.ts:44-62`). | source-verified |
| Aliases | `fieldId|field_id`, `mode`; the domain validation schema admits them. | source-verified |
| Reachable | Requires an installed drainage record for outlet/block; otherwise `NOT_FOUND` with `enablingTool: 'install_tile'` (`src/farmbench/engine/water-operations.ts:705-715`, `:745-755`). Free actions. | source-verified |
| Executed | `outlet` -> `setDrainageOutlet` writes `outletControl` and `outletSetDay` (`water-operations.ts:698-735`). `block/unblock` -> `setDrainageBlocked` locates the field and the registry wrapper persists through `src/farmbench/engine/tile-drainage.ts#setOutletBlocked` (`water-operations.ts:319-344`; `tile-drainage.ts:170-175`). | source-verified |
| Effective | The per-quarter-day agronomy flux reads retention: `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` computes `drainageRetentionFactor = controlledDrainageRetention(field.drainage, day)` and passes it to `tileDrainageForSoilWater` and `updateSoilWithFlux` (`agronomy-field-weather.ts:299-317`); `updateSoilWithFlux` applies it to both tile and gravity drainage (`src/farmbench/engine/soil.ts:538-570`). Trafficability reads `tileReopensField` in `agronomy.ts:1430-1444`. | source-verified |
| Night | `src/farmbench/engine/automation.ts#advanceDrainageNight` (`automation.ts:300-360`) calls `drainageNightEffects`, persists the decayed record, `trafficabilityGain` and `pondDepthMm`, and posts annual maintenance once on day 1. | source-verified |
| Observable | `get_drainage_field` status shows outlet mode, set day and retention pct (`infrastructure.ts:960-980`); block action response names the inverse action (`water-operations.ts:338-343`). | source-verified |

## Trace

- Outlet: `controlled` -> `controlledDrainageRetention = min(0.6, 0.35 + min(age,30)/100)` (`water-operations.ts:764-777`), then `outletControlFactor = 1 - retention` inside `effectiveDrainageCoefficientMmPerDay` (`tile-drainage.ts:7-15`, `:187-206`).
- Block: coefficient x 0.25 (`:196`), persisted on the field; unblock clears it.
- Retention layering (D-06): the same retention also lowers the excess-water baseline in `tileDrainageForSoilWater` (`:222-240`) and the gravity term in `updateSoilWithFlux` (`soil.ts:540-551`), so actual water retained can exceed the published 35-60% band; the direction is safe (more retention, less drainage) but the effective number is not the published one.
- Night: the agronomy flux is the sole writer of soil water; the Night seam is advisory for `drainedMm` and authoritative for decay, trafficability gain, ponding and maintenance (documented at `tile-drainage.ts:735-750`).
