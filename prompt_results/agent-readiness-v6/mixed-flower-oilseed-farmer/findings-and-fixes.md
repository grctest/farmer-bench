# Findings and fixes — The mixed flower + oilseed sunflower farmer

Re-run against current source on 2026-11-28. Audit control: seed **1** (recorded, **not executed**); ruleset **`standard`**; opening scenario **`standard`**; horizon **365 days / 1460 ticks**. No probe or live provider (no authorization) — runtime **not runtime-probed**. Labels: **source-verified**, **committed-artifact**, **historical**. Economics separate and **not verifiable** from source. No fix applied during this audit.

## Resolved in current source (now-fixed / do not re-report) — source-verified

- **AUD-03 — FIXED.** `sell_direct` calls `buyerStandingBlock(state, channelId)` before pricing (`tools/registry/market-channels.ts:359-370`). Do not re-report.
- Prompt premise (no flower crop id / no stem-bunch unit) is false in current source — see AUD-01. (HI-04 flower transplants fixed in the sibling folder; not central here.)

## AUD-01 — High — stale premise, not a source defect

**source-verified.** `FLOWER_CROP_IDS = ['cut_flowers','sunflower_flowers']` (`catalog/schemas.ts:68`); oilseed `sunflower` remains a distinct canonical id with a `lb` price (`catalog/data/crops/sunflower.json`, **committed-artifact**). `flower-contract.ts#isFlowerCropId` rejects `sunflower`. `CHANGELOG.md:7` records the flower addition. Prior reports are **historical**.

**Fix (exact symbol):** regenerate the premise of `prompts/scenario-prompts/92-99-*.md` (out of scope here). **Positive:** source scan resolves both flower ids and the oilseed id. **Negative:** pre-flower commit resolves none.

## AUD-02 — Medium — flowering heat rule has no flower branch

**source-verified.** `floweringHeatGroup` (`engine/crop-zones.ts:1338-1372`) and `FLOWERING_HEAT_RULES` (`engine/timing-curves.ts:595`) have no flower branch/key; sunflower (oilseed) is present, ornamental flowers are not. Heat reaches both blocks only through generic weights.

**Fix (exact symbol):** add flower branches in `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` and keys in `engine/timing-curves.ts#FLOWERING_HEAT_RULES`. **Positive:** hot bloom lowers flower grade/price vs cool control. **Negative:** unchanged.

## MX-04 — Medium — no flower variety rows for the two blocks

**source-verified.** `catalog/data/varieties/varieties.json` has no `cut_flowers`/`sunflower_flowers` rows, so `get_variety_ranking` (`engine/varieties.ts#varietiesForCrop`, `#rankVarieties`) cannot compare named flower varieties against oilseed varieties. Florist identity instead falls back to the seed SKU (`tools/registry/markets-specialty.ts#deriveIdentityRecord`).

**Fix (exact symbol):** add flower variety rows in `catalog/data/varieties/varieties.json` and confirm `engine/varieties.ts#varietiesForCrop` serves them, or document the seed-SKU fallback in `lat.md/flowers.md`. **Positive:** a named flower variety appears in `get_variety_ranking` and persists on a flower lot. **Negative:** empty flower ranking while oilseed returns rows.

## MX-05 — Low — no distinct flower lot-id namespace

**source-verified.** `applyFlowerHarvestCompletion` (`engine/crop-completion.ts:1367`) mints `L-${order.id}`, the same prefix oilseed lots use (`crop-completion.ts:2204`). Separation relies on `productId`, `unit` (`FLOWER_SALE_UNIT='bunch'`) and `handlingClass` (`flower-contract.ts#isFlowerLot`), not on disjoint id namespaces.

**Fix (exact symbol):** prefix flower lot ids in `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` and add a namespace assertion in `engine/state/invariants-extra.ts#assertHistoryAndGradedLots`. **Positive:** flower/oilseed lot ids are disjoint and cross-namespace sale rejected. **Negative:** a flower lot can be offered to an oilseed channel, rejected only by unit gate.

## MX-06 — High — no cull outlet for flower rejects

**source-verified.** No channel in `markets.json` accepts `cull` grade; `oil_crush` buys only oilseed `sunflower` in pounds, so a bunch cannot enter by alias. `lat.md/flowers.md:43,47` advertises a nonexistent `flower_cull` channel.

**Fix (exact symbol):** add a `flower_cull` bunch-denominated channel in `catalog/data/markets/markets.json`. **Positive:** cull bunch sells once. **Negative:** cull bunch rejected (current behavior).
