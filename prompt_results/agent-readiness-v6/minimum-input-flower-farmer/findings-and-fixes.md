# Findings and fixes — The minimum-input flower farmer

Re-run against current source on 2026-11-29. Control: seed **1** (recorded, not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, horizon **365 days / 1460 ticks**; runtime **not runtime-probed**. Labels: **source-verified**, **committed-artifact**, **historical**. Economics not verifiable from source. No fix applied during this audit.

## Resolved in current source (now-fixed / do not re-report) — source-verified

- **MI-04 — FIXED.** `applyFlowerHarvestCompletion` posts a `Flower cut labour (…)` ledger line debiting `labor` / crediting `cash`, sized by `handHarvestLabourRequirementForCrop` and divided by `workerSkillFactor` (`engine/crop-completion.ts:1359-1399`). The per-cut cut is a real cash charge. (`postFlowerCutLabour` in `engine/labor.ts:195` has no caller — a doc-helper drift only; the live path is inline.)
- **MI-06 — FIXED.** `flower_cull` channel (`catalog/data/markets/markets.json:108-122`) has `accepted_grades:["cull"]`, `capacity_unit:"bunch"`, `-60%` premium; `isCullChannel` (`engine/direct-channels.ts:76`) and the grade gate (`tools/registry/market-channels.ts:542`) admit cull bunches. `lat.md/flowers.md:53,57` now documents the live channel.
- **AUD-03 — FIXED.** `buyerStandingBlock(state, channelId)` runs before pricing (`tools/registry/market-channels.ts:359`).
- **HI-04 — FIXED.** Flower ids are in `TRANSPLANT_CROPS` (`engine/transplants.ts`).
- Prompt premise (no flower crop id / unit / channel) is false in current source — see AUD-01.

## AUD-02 — Medium — flowering heat rule has no flower branch (still reproduces)

**source-verified.** `floweringHeatGroup` (`engine/crop-zones.ts:1343-1377`) returns only for corn/soybean/sorghum/sunflower (oilseed)/pumpkin/canola/small-grain; `FLOWERING_HEAT_RULES` (`engine/timing-curves.ts:595-653`) has no `cut_flowers` or `sunflower_flowers` key. Ornament bloom heat stress reaches grade only through generic quality weights, so the shoestring persona's lack of climate protection has no calibrated flower-grade consequence.

**Fix (exact symbol):** add flower branches in `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` and flower keys in `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES`. **Positive regression:** a hot bloom lowers flower grade and realized bunch price vs a cool control at seed 1. **Negative:** hot and cool controls grade identically, confirming the rule is unwired.

## MI-05 — Medium — no-cooler holding mode engine-only, no live caller (partially resolved)

**source-verified.** `FlowerNightInput.holdingMode?: 'cooler' | 'no_cooler'` and `NO_COOLER_TEMPERATURE_C/RH_PCT` now exist in `engine/flower-quality.ts:127,130-131`, and `advanceFlowerQuality` branches on `no_cooler` (`:145-152`). However the only live caller, `engine/crop-quality.ts:1040-1049`, passes `holdingTemperatureC`/`holdingRhPct` but never `holdingMode`; no tool writes it. The public `hold_flowers` path (`tools/registry/storage.ts:1039-1089`) actually requires a serviceable flower cooler via `flowerCoolingGate`, so a genuinely cooler-less holding path is not selectable. The prior "no no-cooler path" finding is therefore half-resolved: the decay variant is modeled but unreachable.

**Fix (exact symbol):** thread `holdingMode` from a public field/action in `src/farmbench/tools/registry/storage.ts#holdFlowers` through the persisted `storageQuality` consumed by `src/farmbench/engine/crop-quality.ts#…` (the `advanceFlowerQuality` call site). **Positive:** an `unheld` lot decays at 24 °C/55% RH and grades down faster than a held control at seed 1. **Negative:** both decay identically because `holdingMode` is never set.

## AUD-01 — Low — stale prompt premise (not a source defect)

**source-verified / committed-artifact.** `FLOWER_CROP_IDS = ['cut_flowers','sunflower_flowers']` (`catalog/schemas.ts:68`), `FLOWER_SALE_UNIT='bunch'` (`engine/flower-contract.ts:25`), `florist_direct`/`flower_cull` channels (`catalog/data/markets/markets.json`), and `CHANGELOG.md:7` confirm the enterprise. Prior reports are **historical** leads only.

**Fix (exact symbol):** regenerate the premise of the scenario prompt (out of scope here); keep `lat.md/flowers.md` as the map. **Positive:** source scan resolves every cited flower symbol. **Negative:** a pre-flower commit resolves none.
