# Stage 5 — Sufficiency: pH quality factors converting nutrient pools into growth limits

## Intended behavior

Corrected pH should convert nutrient sufficiency into realized growth: `phQualityFactor` moves the daily quality multiplier, which accumulates into `cumulativeQuality` and then yield (`lat.md/crops.md#Crops and soil#Soil`, `lat.md/crops.md#Crops and soil#Yield and harvest`, `src/farmbench/engine/agronomy.ts#createAgronomySystem`). The agent verifies sufficiency gains after liming.

## What works now

- **The wiring is real.** `createAgronomySystem` (`src/farmbench/engine/agronomy.ts:394`) folds `phQualityFactor(cropNutrients.soil.ph)` into the `nutrientQuality` term passed to `advanceFieldCrop`: `nutrientQuality: cropNutrients.nutrientQuality * phQualityFactor(cropNutrients.soil.ph)` (`src/farmbench/engine/agronomy.ts:993-995`). `dailyQualityProduct`/`cumulativeQuality` then feed harvested yield (`lat.md/crops.md#Crops and soil#Yield and harvest`, `src/farmbench/engine/yield.ts#harvestedYield`). So liming *can* change yield if pH is off-neutral.
- **Nutrient sufficiency itself is live.** `nutrientSufficiency(actualUptake, potentialDemand)` (`src/farmbench/engine/soil.ts:568-578`) is called in `crop-nutrients.ts:228`; `nutrientQuality` is the Liebig minimum of N/P/K sufficiency times burn and fruit-set factors (`src/farmbench/engine/crop-nutrients.ts:262-279`).
- **`phQualityFactor` has the intended shape.** It returns 1 inside `[6,7]`, falls linearly to 0.7 at pH 5 or 8 (`src/farmbench/engine/soil.ts:507-514`). `applyLime` shifts pH toward 6.8 (`:492-501`), and the probe confirmed a real pH change (6.5 → 6.545).

## What is broken / missing now

- **Neutral starting pH makes the factor inert.** Both the opening pH (6.5) and the limed pH (6.545) are inside `[6,7]`, so `phQualityFactor` returns 1 before and after. The probe's limed season therefore had identical pH quality; the sufficiency→growth conversion was unchanged. This is LIME-1 and is the decisive failure of the strategy's value proposition.
- **No reachable path to an acidic field.** `INITIAL_NUTRIENTS` spans pH 6.4–6.6 for every texture (`src/farmbench/engine/soil.ts:162-172`), and no opening scenario overrides pH. The only acidifying mechanism reachable from tools is nitrogen fertilizer (`src/farmbench/engine/crop-operations.ts:222-227`: `ph: Math.max(4.5, soil.ph - rateLbPerAcre * 0.0002)`), which is far too weak to cross below 6 at normal rates and is explicitly out of this persona's scope. The acidic limb of `phQualityFactor` is effectively dead code for the player.
- **pH is not part of `nutrientSufficiency`.** It is a separate trailing multiplier on daily quality. The design wording "pH converting nutrient pools into growth limits" is accurate only in the sense that it gates the already-computed sufficiency; there is no nutrient-pool interaction inside `nutrientSufficiency` itself. An agent reading only sufficiency reads cannot detect a pH penalty.
- **No pH readout in the standard observation** (stage 1 / LIME-6), so verifying sufficiency gains after liming requires the dedicated `get_soil_status` tool.

## Exact fixes

- Provide an acidic opening or a player-reachable acidification/soil-test scenario so the `ph < 6` limb of `phQualityFactor` can matter within 365 days (LIME-1). Concretely, set `soil.ph` to ~5.2 on a seed-varied field in `src/farmbench/engine/state/opening-scenarios.ts` / `src/farmbench/engine/scenario.ts:364-374` and verify that one 2 t/ac lime application lifts `phQualityFactor` measurably (a 2 t/ac application shifts pH by 30% of the gap to 6.8).
- Add `ph` and an aggregate `nutrientSufficiency`/`phQualityFactor` readout to `FieldObservation` (`src/farmbench/engine/observe.ts:169-186`) so the agent can verify the sufficiency gain without a second tool (LIME-6).
- If the intent is for pH to modulate nutrient uptake, fold `phQualityFactor` into the uptake term in `src/farmbench/engine/crop-nutrients.ts:220-228` instead of only multiplying downstream quality; otherwise keep the current wiring and document the separation.
