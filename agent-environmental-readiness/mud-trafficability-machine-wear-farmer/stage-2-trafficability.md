# Stage 2 — Trafficability

The agent asks: is fieldwork genuinely blocked when soil is saturated or frozen? The answer is structurally yes and practically almost never — the gate is real, but the trigger is uncalibrated and its reason is dead code.

## What works

- `isTrafficable` (`src/farmbench/engine/soil.ts:448-456`) is a real, state-derived block: it returns `false` when `soil.temperatureC < 2` (frozen/cold) or when the plant-available water fraction `(waterMm - wiltingPointMm) / (fieldCapacityMm - wiltingPointMm) >= 0.95` (saturated). It uses *dynamic* `waterMm`, not the static `saturation` constant. [[lat.md/crops#Soil]]
- The result is written into `field.trafficable` by the nightly agronomy pass (`src/farmbench/engine/agronomy.ts:789-799`, `:859`): `!floodActive && (isTrafficable(soil) || tileReopensField(...))`. Tile drainage can legitimately reopen a wet field, and an active flood forces it closed. [[lat.md/land-water#Drainage]]
- The boolean is a hard gate at order creation: `createPlantingWorkOrder` returns `FIELD_NOT_TRAFFICABLE` (`registry-work-order-planting.ts:198-200`, zoned path `:893-894`) and the harvest helper does the same (`registry-work-order-harvest.ts:70-72`, `:296-297`). `FIELD_NOT_TRAFFICABLE` is a registered result code (`tool-codes.ts:151`) with `rejected` status. [[lat.md/tool-domains#Result codes]]
- It is also a hard gate at execution (see stage 4): queued dispatch and resume skip unfit fields (`scheduler/index.ts:525`, `:829`, `:871`). This is real state withholding, not a warning.

## What is broken or missing for an AI agent

- **`soilTrafficabilityReason` is dead (F-03).** `soil.ts:322-326` implements reason-specific classification, but no production caller invokes it; only the alias `trafficabilityReason` (`:342`) and public barrels reference it. The agent gets a boolean, never `saturated` or `frozen`. The frozen threshold also disagrees (`<=0` vs `<2`).
- **The saturated trigger is practically unreachable (F-04).** `dailyWeather` (`src/farmbench/engine/weather.ts:103-148`) computes `precipMm = (MONTHLY_NORMALS.precip / daysInMonth) * rainIntensity` with `rainIntensity = 4*(0.6+0.4*u2)/1.28`, capped near 3.125× — roughly 8–13 mm on the wettest growing-season days. `createSoil` starts fields at `0.7 * fieldCapacityMm` (`soil.ts:189`), and `updateSoilWithFlux` drains everything above field capacity (`:356-359`) and caps infiltration at 50 mm (`:350`). Reaching 95% of available water (for loam, ~194 mm of a 200 mm capacity) is exceptional, so a saturated block almost never fires in a normal season. The frozen branch fires in winter, when little fieldwork is planned.
- **No path exists to "push through" (F-02).** Both creation tools reject unfit fields with no documented override argument (e.g. `plant_field` has no `trafficOverride`), so the agent can never choose to accept wear in exchange for getting work done. The persona's central experiment is unrepresentable.
- **The gate uses a nightly snapshot.** `field.trafficable` is only refreshed in the agronomy Night pass (`agronomy.ts:859`); a mid-day frost or soak is not seen until the following night. There is no `get_trafficability(fieldId)` live read.
- **Static `saturation` corrupts adjacent wet gates (F-08).** `SOIL_NITROGEN_BASELINES` pins `saturation` to 0.415–0.51 (`soil.ts:89-132`), copied once at `:198` and never updated. The drown-out condition `soil.saturation >= 0.99` (`agronomy.ts:1058`) and wet-roll/compaction gates therefore cannot fire, even when a field is genuinely soaked — so the *consequence* side of mud is missing (stage 6).

## How to fix

- Wire `soilTrafficabilityReason` into the trafficability write-back and expose the reason via `get_field_status`/`FieldObservation`; align the frozen threshold to `< 2` in both helpers. [[lat.md/tools#Observations]]
- Calibrate the saturated trigger: use water-filled pore space or a fraction of field capacity that the shipped weather can reach, add a short rain-accumulator so multi-day wet spells can close a field, and assert a fixed-seed test that at least one spring field flips `trafficable:false`. [[lat.md/weather#Daily weather]]
- Add a documented, costly override on planting/harvest work orders (e.g. `trafficOverride:true`) that permits the work but applies a weather-driven wear/fuel penalty (F-01), so "pushing through" becomes a real trade-off. [[lat.md/scheduler#Work orders]]
- Replace static-`saturation` gates with dynamic water, and recompute trafficability at dispatch time from live soil.

## Evidence

Source-verified: `soil.ts:89-132,177-203,322-342,345-430,448-456`; `agronomy.ts:789-799,859,1058`; `weather.ts:103-148`; `registry-work-order-planting.ts:198-200,893-894`; `registry-work-order-harvest.ts:70-72,296-297`; `tool-codes.ts:151`; `scheduler/index.ts:525,829,871`. No runtime probe (EIO/no `bun`), see folder README.
