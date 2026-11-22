# Stage 5 — Fieldwork and stress effects

This stage is the one part of the lens that is genuinely live: rain-driven trafficability and crop water stress do change daily simulation state and settlement. `weatherForRunDay` is the single regime-aware weather source; agronomy divides daily precipitation across four phase ticks, writes soil water, recomputes trafficability and water stress, and those values gate fieldwork and fold into crop quality. The gaps here are that the rain is the *legacy* rain (not the calibrated regime), the wet-soil gates beyond trafficability read a static saturation constant, and the trafficability reason is never surfaced.

## What works

- `weatherForRunDay` (`src/farmbench/engine/weather.ts:956-971`) is the shared resolution used by agronomy (`src/farmbench/engine/agronomy.ts:515`), livestock (`livestock.ts:334`) and husbandry (`livestock-husbandry.ts:124`), so the rain that reaches crops is the same rain other systems see. [[lat.md/weather#Weather and climate#Daily weather]]
- Rain reaches soil water for real: `updateSoilWithFlux(field.soil, { precipMm: drought ? 0 : localWeather.precipMm / 4, ... })` at `agronomy.ts:694-702` (the ÷4 is the per-phase share). P and K runoff (`:704-712`), tile-blowout rolls keyed on `rainMm` (`:584-590`), pollination forage weather (`:737-742`) and grain-quality rain factors (`crop-quality.ts:35-58`) all consume realized rain.
- **Trafficability is dynamic, not a static flag.** The agronomy tick recomputes `trafficable` from `isTrafficable(cropNutrients.soil)` (plus flood/tile-drainage reopening) at `agronomy.ts:789-799` and writes it to field state (`agronomy.ts:859`, per the crops-only audit). `isTrafficable` (`soil.ts:448-456`) returns false below 2 °C or when `(waterMm − wiltingPoint) / (fieldCapacity − wiltingPoint) ≥ 0.95`; a soaking rain genuinely blocks field work. [[lat.md/crops#Crops and soil#Soil]] [[lat.md/land-water#Land, leases, and water#Drainage]]
- **Water stress is dynamic and reaches settlement.** `waterStress` (`soil.ts:438-445`) computes `1 − (waterMm − wiltingPoint)/(fieldCapacity − wiltingPoint)`; agronomy folds `legacyWaterQuality: 1 − waterStress(cropNutrients.soil)` at `agronomy.ts:1127`, and yield applies stage-weighted `WATER_STRESS_KY` / `etDeficitYieldFactor` (`src/farmbench/engine/yield.ts:40,103,121`; [[lat.md/crops#Crops and soil#Yield and harvest]]). Lodging also prices `precipMm` (`yield.ts:281-312`).

## What is broken or missing for an AI agent

- **The rain driving all of this is the legacy generator.** Every consumer above reads `localWeather.precipMm` from `dailyWeather` (`weather.ts:103-148`), not `gammaPrecipMm` or the Markov chain. So rain *is* consequential, but calibrated precipitation *structure* is not — wet bands and the 154 mm anchor gap never change trafficability or stress beyond what the old normals table produces.
- **Wet-soil gates beyond trafficability can never fire.** `soil.saturation` is a texture constant of 0.415–0.51 (`soil.ts:88-130`, copied once at `:198`) and is never recomputed by `updateSoilWithFlux`. The drown-out gate `cropNutrients.soil.saturation >= 0.99` (`agronomy.ts:1058`) is permanently false; other `saturation > 0.85` style gates in the crop/planting paths are likewise unreachable. Heavy rain alone cannot drown a stand.
- **No trafficability reason is exposed.** `soilTrafficabilityReason` (`soil.ts:322-326`, alias `:342`) has no production caller, so a blocked field returns a bare boolean rather than `'saturated'` vs `'frozen'`, preventing the agent from choosing between drainage, waiting, or a frost-sensitive plan.
- **No work-order gating on rain bands.** There is no tool/alerts path that turns an upcoming rain band into a `work_order` pause or an `enablingTool` suggestion; the agent must infer trafficability from a boolean after the fact. [[lat.md/scheduler#Work scheduling#Standing night automations]] night automations only propose irrigation from a moisture rule, not rainfall structure.

## How to fix

- Once the calibrated generator is wired (F-01), keep `weatherForRunDay` as the single source so all these consumers automatically see the new rain — no duplicate weather paths.
- Replace the static-saturation gates with dynamic water-filled pore space (`waterMm / (saturation * 1000)`, or the `fraction` already computed in `isTrafficable`); add a seeded test that a heavy-rain day flips drown-out and the roll-too-wet gate.
- Return `soilTrafficabilityReason(field.soil)` from `get_field_status` and in work-order rejection data, and add a `rainBand` alert with `enablingTool` for `activate_work_order`/fieldwork rescheduling.
- Add a work-order resume/advice path that uses the new `rainMmLast48h` and forecast rain band before committing a planting or till order.

## Evidence

Source-verified: `weather.ts:103-148,956-971`; `agronomy.ts:515,551-556,584-590,694-702,704-712,737-742,789-799,859,1058,1127`; `soil.ts:88-130,198,322-326,342,438-445,448-456`; `yield.ts:40,103,121,281-312`; `crop-quality.ts:35-58`; `livestock.ts:334`; `livestock-husbandry.ts:124`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
