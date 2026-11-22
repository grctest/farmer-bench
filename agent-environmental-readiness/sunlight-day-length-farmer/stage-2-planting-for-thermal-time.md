# Stage 2 — Planting for thermal time

The question: does a planting work order settle into a stand whose development accumulates GDD from the correct sowing date and the crop's true base/GDD target? **Yes** — the settlement path is real and preserves the sowing day, base temperature, upper cutoff and GDD target. What is missing is any light-aware planting advice: no tool or observation connects day length or solar radiation to the planting decision, so the agent's "plant so sensitive stages land in favourable light" edge has no lever. [[lat.md/scheduler#Work orders]] [[lat.md/crops#Crop development]]

## What works

- `createPlantingWorkOrder` resolves the crop from the catalog and returns `cropGddToMaturity: crop.gdd.to_maturity_c_days` in the `REPLANT_REQUIRED` advice and `varietyGddTarget` for named varieties (`src/farmbench/tools/registry-work-order-planting.ts:63-174,404-411`). So GDD-to-maturity *is* reported around planting, if only in advice data.
- The work order binds a machine/operator or queues with `enablingTool: activate_work_order` ([[lat.md/tool-domains#Work-order tools]]); a failed activation does not consume seed. The scheduler advances it (`src/farmbench/engine/scheduler/index.ts#runScheduler`), and `applyCropWorkOrderCompletion` routes `plant_crop` to `applyPlantCompletion` (`src/farmbench/engine/crop-completion.ts:1224-1306`).
- `applyPlantCompletion` writes the stand with `plantingDay: completedClock.day`, `plantingYear: completedClock.yearIndex`, `baseTempC: crop.gdd.base_c`, `upperTempC: crop.gdd.upper_c`, `gddTarget: effectData.varietyGddTarget ?? crop.gdd.to_maturity_c_days` (`crop-completion.ts:633-668`), via `createCropStand` (`src/farmbench/engine/phenology.ts:140-185`). Sowing date and thermal parameters are therefore stored on the stand at settlement — GDD accrues from the real sowing tick.
- Crop catalog GDD data is per-crop and validated: `assertCanonicalGddUnits` (`src/farmbench/catalog/crops.ts`) enforces canonical Celsius-days ([[lat.md/catalog-loaders#Calendar, crops, varieties]]); e.g. corn base 10/upper 30/1425 GDD, soybean 10/30/1200, winter wheat 0/25/1650 ([[lat.md/core-primitives#Units]]).
- Replant is reachable only for a `stage: 'failed'` stand (`crop-completion.ts:447-451`; `registry-work-order-planting.ts:125-137`) — a different kill-gate family (frost/drown/hail/drought/heat, `agronomy.ts:1029-1107`), not a light/thermal failure. [[lat.md/crops#Planting timing and weather losses]]

## What is broken or missing for an AI agent

- **No light-based planting advice or enabling tool.** The catalog exposes `gdd.vernalization_included` (`true` only for winter wheat, `src/farmbench/catalog/data/crops/winter_wheat.json:9`), but the engine never reads it (only catalog schema/key code at `catalog/schemas.ts:162` and `catalog/crops.ts:45`), and no crop publishes photoperiod metadata. There is no tool that tells the agent "this crop is photoperiod-sensitive; plant by day X so flowering lands in long days," and no `enablingTool` attached to a light/thermal gate. [[lat.md/tool-domains#Schema fallbacks]]
- **The only light-sensitive crop cannot mature in one 365-day season.** Winter wheat's catalog planting window is Aug 25–Oct 5 (`winter_wheat.json:11-19`), which maps to run days ~178–219 (the March→February crop year, `src/farmbench/core/calendar.ts:9`). From an Aug 25 sowing, only ~187 days remain; the monthly-normal thermal GDD remaining (base 0) is on the order of ~1250 at most (`weather.ts:72-89,103-148`), below the 1650 GDD target (maturity at 0.95×1650 ≈ 1568, `crop-completion.ts:414-425`), and vernalization/photoperiod gating reduces it further. This is an analytical estimate from source constants (a runtime probe is blocked by environment EIO) but it means the persona's flagship photoperiod crop is very likely unharvestable in the scored year.
- `get_crop_guide` reports GDD target from the separate `ZONE_GDD_TARGETS` table (`observability.ts:1030`), not from the catalog row used at settlement, so two GDD targets can disagree.

## How to fix

1. Do **not** change the working settlement path. Instead publish the missing inputs: add `baseTempC`, `upperTempC`, `gddTarget`, `vernalization_included`/`requiredChillingHours` and photoperiod metadata to `get_crop_guide` from the resolved catalog row, and surface them in `FieldObservation` once planted.
2. Add a `get_planting_thermal_advice` read tool (or enrich `get_crop_guide`) that uses `dayLengthHours(day, AMES_ANCHOR.latitudeDeg)` and the seeded weather to show projected GDD accumulation and flowering day for a proposed sowing date, with `enablingTool: 'plant_field'`.
3. Rebalance winter wheat's GDD target / planting window (or support multi-year carry-over within the scored horizon) so a photoperiod-sensitive crop can actually mature inside one season; add a seeded test that a day-length-sensitive planting reaches `mature` and is harvestable by day 365.
4. Make `get_crop_guide` read `crop.gdd.to_maturity_c_days` from the catalog bundle so advice matches settlement.

## Evidence

Source-verified: `registry-work-order-planting.ts:63-174,404-411`; `crop-completion.ts:447-451,633-668,1224-1306,414-425`; `phenology.ts:140-185`; `scheduler/index.ts#runScheduler`; `catalog/crops.ts`; `catalog/data/crops/winter_wheat.json:1-26`; `core/calendar.ts:9,55-67`; `weather.ts:72-89,103-148`; `agronomy.ts:1029-1107`. Runtime probe unavailable (environment EIO), see folder README.
