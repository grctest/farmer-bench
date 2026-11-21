# Stage 3 — Feeding (rations, FCR, growth)

The agent feeds phase-appropriate rations and grows hogs to market weight on a feed-conversion curve within one season. Design intent: `SPECIES_RATIONS` defines complete rations, `evaluateRation` scores a mix, `heatIntakeFactor`/`assessBunkSpace`/`rationSwitchPenalty` adjust intake, and growth converts feed to gain through FCR (`lat.md/livestock-systems#Livestock systems#Nutrition and growth`, `lat.md/nutrient-herd-detail#Reserves and mortality`).

## Intended behavior

- Swine need a complete base-grain + protein + roots + mineral ration; missing components reduce output (`SPECIES_RATIONS.swine`, `src/farmbench/engine/livestock-ration.ts:79-83`).
- `evaluateRation` returns completeness and an `outputMultiplier` (1.0 complete, 0.7 substitute-only, 0.45 otherwise) (`src/farmbench/engine/livestock-ration.ts:142-194`).
- Calibrated baselines (`feedConversionRatio = 3`, `weanWeightKg = 7`, `marketWeightKg = 140`) live in `SPECIES_GROWTH_CURVES` and `SPECIES_LIFECYCLE_BASELINES` (`src/farmbench/engine/livestock-growth.ts:64-75`, `src/farmbench/engine/calibrated-livestock.ts:41-89`).

## What works now (verified seed 1)

- Feeding is real: `manage_livestock action=feed inventoryLotId=<grain lot> quantityKg=100 components=[...]` draws down the lot and books `feedReserveKg`, `feedReserveValueCents`, feed quality and a `feedLot` seam (`src/farmbench/tools/livestock/registry-livestock.ts:213-435`). Water is a separate real action (`:990+`).
- Growth is real and reaches market weight **when the full ration is declared**: with `components` including a literal `fodder-roots` string, a 40-head herd went 60 → 140 kg (capped) by ~day 102, health 100 when watered (`avgWeightKg` set at `src/farmbench/engine/livestock-tick.ts:755-758`, cap in `src/farmbench/engine/livestock.ts:402-406`).
- Reserve coverage, `rationSwitchPenalty`, `heatIntakeFactor`, `sizeWater`, `assessBunkSpace` and hazard checks are all implemented and reachable through the feed handler (`src/farmbench/engine/livestock-ration.ts`, `src/farmbench/engine/livestock-husbandry.ts:307-328`).

## What is broken or missing now

- **SP-1 (High, STILL OPEN) — phantom `fodder-roots` halves gain.** `SPECIES_RATIONS.swine.required` still contains `fodder-roots` (`src/farmbench/engine/livestock-ration.ts:81`), but no such SKU exists in `src/farmbench/catalog/data/products/feed.json` (only `layer-ration`, `cattle-grain`, `soy-meal`, `mineral-mix` at lines 6/21/37/53). Missing it yields `outputMultiplier = 0.45` (`livestock-ration.ts:192`) which multiplies `gainMultiplier` in `herdDiscipline` (`src/farmbench/engine/livestock-husbandry.ts:146`). **Seed-1 A/B over 122 days:** buyable components only → 102.5 kg; same plus the literal `fodder-roots` string → 140 kg (cap). The string is accepted because `rawComponents` is an unconstrained string list filtered only by length (`registry-livestock.ts:261-268`) — an exploit loophole as well as a data gap. v1 F5 confirmed still open.
- **SP-17 (Medium, NEW) — the `components` ration list is advisory; only one lot is consumed.** `feedLivestock` draws quantity only from `inventoryLotId` (`registry-livestock.ts:225-257`); `components` merely stamps `feedLot` for `evaluateRation` (`:269`, `:417`). Ordering soy-meal and mineral-mix does not mean pigs eat them unless separate `feed` calls are made from each lot. The "complete ration" is therefore a declared-string check, not a real multi-lot draw.
- **SP-7 (Medium, STILL OPEN) — calibrated FCR/curve not wired.** The live tick uses inline `GROWTH_RATIO.swine = 3.2`, `START_WEIGHT_KG.swine = 60`, `CAP_WEIGHT_KG.swine = 140` (`src/farmbench/engine/livestock.ts:392-406`, consumed at `src/farmbench/engine/livestock-tick.ts:740-758`). `feedForGainKg` (FCR 3.0) and `SPECIES_LIFECYCLE_BASELINES` are only **re-exported** by `livestock.ts:4-9`, never called by the tick. `weightAtAgeKg('swine', 30) ≈ 81 kg` ignores `weanWeightKg = 7` (`src/farmbench/engine/livestock-growth.ts:142-166`). v1 F12/F14 confirmed still open.
- **Daily-gain ceiling is per tick, not per day** — `cohortGrowthPotentialKg` is applied each of 4 ticks/day in `src/farmbench/engine/livestock-tick.ts:748-754`, so the effective ceiling is up to 4× the curve value (v1 F14, still open).
- **SP-9 (Medium, STILL OPEN) — ration/heat/bunk/creep mechanics are all-or-nothing.** `herdDiscipline` early-returns a quiet result when no management seam exists (`src/farmbench/engine/livestock-husbandry.ts:121`); a plain bought pig herd gets no acidosis, bunk or heat penalty until the feed seam exists, and piglet creep loss requires `creepZoneWarmed === false` so the default `undefined` skips it.
- An unwatered herd collapses: probe without `action=water` dropped 40 → 0 head by day 62 while feed piled up; with water, 39 head survived to market weight. Water is a real, mandatory daily chore for the agent.

## Exact fixes

1. Add a buyable `fodder-roots` feed product to `src/farmbench/catalog/data/products/feed.json` (with `supplier_id`) so the documented ration is satisfiable; fix `src/farmbench/catalog/data/animals/animals.json:99` `swine.feed` to `['cattle-grain','soy-meal','fodder-roots','mineral-mix']`.
2. In `feedLivestock` (`registry-livestock.ts:261-268`), validate each `components` string against the catalog (`isRationProduct`/feed catalog) and reject unknown literals, closing the `fodder-roots` string loophole.
3. Either draw real quantities from all declared component lots (consume each `components` lot) or stop claiming a multi-input ration and price a single complete `swine-ration` SKU. Add a seed-1 regression asserting full vs incomplete ration gain differs only by the catalog-backed multiplier.
4. Wire `feedForGainKg`/`SPECIES_LIFECYCLE_BASELINES.swine_finish` into `advanceHerdForTick` (`livestock-tick.ts:738-758`) in place of `GROWTH_RATIO`/`CAP_WEIGHT_KG`, reparameterize `weightAtAgeKg` through the wean knot, and divide the daily gain ceiling by ticks/day.
5. Give every herd default bunk/trough/creep values and remove the all-or-nothing early return at `livestock-husbandry.ts:121`, keeping penalties additive.
