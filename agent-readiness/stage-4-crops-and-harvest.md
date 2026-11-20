# Stage 4 — Crops, tending, and harvest

**Agent goal:** get a crop in the ground inside its window, keep it alive, and bring a mature, dry, high-grade lot to sale.

Intent: `lat.md/crops.md` (soil, development, yield, timing, quality), `lat.md/crop-operations.md` (interventions, hauling, quality, drying), `lat.md/precision-agronomy.md`, `lat.md/weather.md`.

## What works

- A catalog-backed lifecycle exists end-to-end: `plant_field` → scheduler → `advanceAllZones`/agronomy tick → `harvest_field` → `harvestToInventory` lot (`lat.md/crops.md#Crop development`, `lat.md/crops.md#Yield and harvest`; `src/farmbench/engine/crop-completion.ts:888-930`).
- The scripted driver completes a full corn/soybean cycle in all three reference seeds (`docs/reference/scripted-year-baseline.json`, `src/farmbench/runner/scripted.ts:188-639`).
- Supporting operations are wired: `spray_field`, `fertilise_field`, `irrigate_field`, `apply_lime`, `terminate_crop`, `scout_field`, `soil_test`, `manage_forage`, `apply_soil_amendment`, `release_beneficials`, `scout_wildlife`, imagery prescriptions, protected structures, perennials, intercropping (`lat.md/tool-catalog.md#Field and animals`, `lat.md/crops.md#Precision imagery and decision support`).
- Harvest grading, moisture discount, combine settings, header mismatch and rotor loss are real (`lat.md/crop-operations.md#Harvest losses and field history`; `src/farmbench/engine/harvest.ts#combineLossFromSettings`).

## Traps and gaps

1. **Planting windows are not in the prompt.** The engine has per-crop early/late yield slopes, soil-temperature gates, final-planting coverage void and replant triggers (`lat.md/crops.md#Planting timing and weather losses`; `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`), but `PROMPT_TEMPLATE_LINES`/the cheat sheet never mention windows (`src/farmbench/providers/prompt.ts:86-123`). The agent must call `get_crop_guide` / `get_field_budget` itself. **Fix:** include the current crop's planting window in the daily prompt cheat sheet.

2. **Frost override is mandatory on freeze mornings and undocumented in the prompt.** Verified opening-day behavior: `plant_field` on day 1 returned `FROST_RISK` with `forecastMinC: -1.8`, `failedStandRisk: 0.65`, `requiresOverride: true`, warning `frost_gate:freeze_forecast_requires_explicit_override`. Passing `frost_override: true` succeeds (`src/farmbench/tools/registry-work-order-planting.ts:612`; `src/farmbench/engine/weather.ts#frostPlantingGate`). The reference driver avoids hard freezes by waiting for the catalog window and benefits from an auto-override for mild frost on harvest (`src/farmbench/tools/registry-work-order-harvest.ts:180-247`). **Fix:** put `frostOverride` in the cheat sheet and explain mild-vs-hard frost.

3. **Failed stands require agent-initiated termination + replant.** Weather can kill a stand (`crustingStandFactor`, `frostKillFactor`, etc.); the scripted driver checks `cropStand.stage === 'failed'`, calls `terminate_crop`, activates the termination order, and replants inside the window (`src/farmbench/runner/scripted.ts:430-469`). No engine fallback does this. **Fix:** emit a `replant` alert with the enabling tools when a stand fails.

4. **Uncalibrated crop economics (F2).** `README.md:7` explicitly says crop quality/yield factors are "intentionally partial and uncalibrated." Yield stress factors and the value-factor product are real (`src/farmbench/engine/crop-completion.ts:888-911`), but a single corn lot's value swings ~$100k across seeds against ~$55k of fixed costs. See [stage 7](stage-7-agent-loop-and-profit.md). **Fix:** calibrate yield/quality against the fixed-cost floor before claiming profitability.

5. **`manage_storage`'s silent default.** Unknown `manage_storage` actions fall through to `estimate` rather than a `VALIDATION_ERROR` (`src/farmbench/tools/registry/storage.ts:90, default at end of if-chain`). Harmless but can confuse an agent that mistypes an action. Low severity.

6. **Lever that cannot pay.** Disaster aid / grant approval books `paymentCents: 0` with `paymentPendingRates: true` (`src/farmbench/tools/registry/programs.ts:179-201`), so "apply for a grant" is not a revenue action this season.

## Recommended agent crop sequence

1. Read crop guide + forecast/window; pre-order seed in the Evening before the window, with units normalized (strip `/ac`) as the driver does.
2. On a trafficable, non-freeze morning: `plant_field({field_id, crop, seed_units, machine_id, operator:'W-owner', frost_override if needed})`.
3. Poll `get_work_orders` daily; on `paused_operator` + `machine breakdown`, repair + `activate_work_order`.
4. Spray/fertilize/irrigate only with product/water on hand and a certified operator where required (sprayer applicator cert).
5. On `stage === 'mature'` and trafficable: `harvest_field({field_id, machine_id, operator:'W-owner'})`; then handle moisture/drying before sale.

**Next:** [stage 5 — animals](stage-5-animals.md).
