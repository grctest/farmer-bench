# Stage 4 — Imagery and prescriptions

Can imagery produce a real reading, and does applying it change an actual per-zone applied rate or irrigation amount?

Intended behavior: `lat.md/crops.md#Precision imagery and decision support` promises noisy bounded imagery whose hidden truth is never published and whose fresh readings drive real per-zone irrigation multipliers; `lat.md/land-water.md#Water operations` and `#Irrigation timing` cover variable irrigation and sensor irrigation; `lat.md/tool-catalog.md#Crop and animal expansion` registers the VRI/fertigation/imagery groups.

## What works now

- `order_imagery` → OK (90,000¢, `IMG-F-001-0-3-1`); `get_imagery_status` returns the reading, confidence and derived advice (`nitrogenFactor`, `irrigationFactor`) with no hidden truth (`src/farmbench/engine/imagery.ts#orderImagery, #imageryAdvice`; `src/farmbench/tools/registry/imagery.ts:17-92`).
- **Zone precondition is now explicit in the engine (PA-3 largely fixed).** With no zones, `applyImageryPrescription` returns code `NO_MANAGEMENT_ZONES` plus `data.enablingTool:'soil_test'`, `args:{samplingMode:'precision_grid'}` (`src/farmbench/engine/imagery.ts:235-249`), and it reads `managementZones` first so it works under `standard`. After the soil test, the probe apply returned OK (45,000¢) and wrote `variableIrrigation` factors for Z-01..Z-03.
- `set_variable_irrigation` validates against both zone seams (`src/farmbench/engine/variable-irrigation.ts:35-64,130-158`) and stores bounded factors.
- `variable_rate_apply` persists audited per-zone plans after `soil_test` creates zones (see stage 3).
- `listTools()` exposes `order_imagery`, `get_imagery_status`, `apply_imagery_prescription`, `set_variable_irrigation`, `schedule_fertigation`, `variable_rate_apply`; all accept real arguments (schema fallbacks fixed, PA-11).
- Sensor irrigation advice exists and shrinks error with an installed soil probe (`src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice`).

## What is broken or missing now

- **The registry discards the enabling-tool payload (NEW-3, Medium).** The tool handler returns `data:{orderId}` on every failure (`src/farmbench/tools/registry/imagery.ts:60-63`), so the agent sees only `NO_MANAGEMENT_ZONES`, not `enablingTool:'soil_test'` / `args:{samplingMode:'precision_grid'}`. Probe output: `apply_imagery_prescription => NO_MANAGEMENT_ZONES :: {"orderId":"IMG-F-001-0-1-1"}`.
- **Per-zone VRI is still averaged away (PA-5, High).** `settleVariableIrrigation` and `withIrrigationSettlement` now exist (`src/farmbench/engine/variable-irrigation.ts:92-127`) and `crop-zones.ts:973-979` can read `field.vriSettlement`, but **nothing calls the writers**. Whole-field irrigation settlement still multiplies a clamped acreage-weighted mean into `effectiveMm` (`src/farmbench/engine/water-rights.ts:835-840`), and a seed-1 irrigation probe left `field.vriSettlement === null`. A per-zone reading therefore does not change per-zone water; a starved zone cannot be distinguished from a wet one.
- **`schedule_fertigation` still partially commits and ignores zones (PA-16, Medium).** The handler books irrigation, then fertilizer, and returns the fertilizer failure state while the irrigation order may already exist (`src/farmbench/tools/registry/crop-animal-expansion.ts:286-313`). It accepts only `mm/productId/rateLbPerAcre`; the new `planFertigationZoneRates` helper (`src/farmbench/engine/soil-variable-rate.ts:615-656`) has no callers. Probe with un-inventoried product: `INSUFFICIENT_INVENTORY`.
- **Imagery staleness alert is late and nameless (PA-12 residual).** `imageryAlerts` filters only `now > valid` and emits a bare message (`src/farmbench/engine/imagery.ts:295-314`).

## Exact fixes

1. **NEW-3:** in `src/farmbench/tools/registry/imagery.ts:60-63`, propagate `result.data` on failure: `data: { orderId, ...(result.data ?? {}) }`; add a probe assertion that `NO_MANAGEMENT_ZONES` includes `enablingTool`/`args`.
2. **PA-5:** call `settleVariableIrrigation(field, appliedMm)` and `withIrrigationSettlement` in `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` (around `:835-889`), write `vriSettlement`, and have `src/farmbench/engine/crop-zones.ts` apply each zone's `effectiveMm` to zone soil water. Alternatively rename the helper to `wholeFieldIrrigationFactor` and correct `lat.md/crops.md#Precision imagery and decision support` / `lat.md/land-water.md:57`.
3. **PA-16:** in `src/farmbench/tools/registry/crop-animal-expansion.ts:286-313`, validate both orders (inventory, capacity, zones via `planFertigationZoneRates`) before persisting either, create both in one state transition, and accept an optional `zoneRates[]` routed through `applyVariableRateToField`.
4. **PA-12 residual:** emit `imageryAlerts` before expiry (`validUntilDay - 3`) with `enablingTool:'apply_imagery_prescription'` and, for new fields, `enablingTool:'order_imagery'`.
