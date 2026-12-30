# Stage 9 — Drainage interaction

**Stage verdict: Partially functional (source-verified).** The drainage seams
share the same soil-water state as irrigation; the controlled-outlet retention
term is inverted.

## Trace

| Gate | Item | Evidence |
|---|---|---|
| Shared state | `tileDrainageForSoilWater` and the irrigation settlement both write `field.soil.waterMm` | `agronomy-field-weather.ts:296-320`, `water-rights.ts:1937-1957` |
| Drainage coefficient | `effectiveDrainageCoefficientMmPerDay` = design × condition × blowout(0.15) × outletBlocked(0.25) × control × assetService | `tile-drainage.ts:264-283` |
| Blocked outlet | `manage_water_ops action=block/unblock` → `setDrainageBlocked` → `setOutletBlocked`; observable on `get_drainage_status`/`get_field_status` | `water-operations.ts:787-820`, `water-operations.ts:387-430`, `infrastructure.ts:1088-1107` |
| Controlled outlet | `manage_water_ops action=outlet mode=free|controlled` → `setDrainageOutlet`, writes `outletControl`/`outletSetDay`; `controlledDrainageRetention` returns 0 when `waterMm >= fieldCapacityMm`, else `min(0.6, 0.35 + age/100)` | `water-operations.ts:748-785, 825-855` |
| Over-irrigation | `applyIrrigateCompletion` clamps retained water at `fieldCapacityMm`, records `wastedWaterMm` and `IRRIGATION_OVERAPPLICATION`; tiles then drain the excess via the same soil seam | `water-rights.ts:1912-1942, 2000-2010` |
| Blocked drainage compounds | blocked outlet reduces effective coefficient to 25%, so over-irrigation water stays in soil longer | `tile-drainage.ts:274` |

## Findings

- **F-03 (Medium)** — `tileDrainageForSoilWater` applies `drainageRetentionFactor`
  by lowering the field-capacity threshold (`fieldCapacityMm * (1 - retention)`),
  so a controlled outlet increases the drainable excess in dry periods rather
  than withholding drainage. This contradicts the documented retention
  behaviour and the `(1 - retention)` use in `updateSoilWithFlux`.
