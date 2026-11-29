# Findings and fixes — The mixed flower + oilseed sunflower farmer

Re-run against current source on 2026-11-29. Control: seed **1** (recorded, not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, horizon **365 days / 1460 ticks**; runtime **not runtime-probed**. Labels: source-verified / committed-artifact / historical. Economics reported separately and not verifiable from source. No fix applied during this audit.

## Resolved in current source (now-fixed / do not re-report) — source-verified

- **MX-04 — FIXED.** `catalog/data/varieties/varieties.json:95-127` now has `cut_flowers_mixed_early/full` and `sunflower_flowers_ornamental_early/tall` rows served by `engine/varieties.ts#varietiesForCrop`/`rankVarieties` (`:190,198`). Named flower varieties can be ranked against oilseed varieties.
- **MX-05 — FIXED.** `applyFlowerHarvestCompletion` mints `FL-${order.id}` (`engine/crop-completion.ts:1306`), disjoint from the oilseed `L-${order.id}` prefix (`crop-completion-harvest.ts:1081`). Separation also uses `productId`, `unit:'bunch'` and `handlingClass` via `flower-contract.ts#isFlowerLot` (`:74`).
- **MX-06 — FIXED.** `flower_cull` channel (`markets.json:108-122`) accepts cull bunches; `oil_crush` buys only oilseed `sunflower` in pounds.
- **AUD-03 — FIXED.** `buyerStandingBlock(state, channelId)` before pricing (`market-channels.ts:359`).

## AUD-02 — Medium — flowering heat rule has no flower branch (still reproduces)

**source-verified.** `floweringHeatGroup` (`engine/crop-zones.ts:1343-1377`) includes oilseed `sunflower` but no ornamental flower; `FLOWERING_HEAT_RULES` (`engine/timing-curves.ts:595-653`) has no flower key. Heat stress on the flower block is only generically weighted, while the oilseed block has its calibrated rule — an asymmetry in the mixed farm.

**Fix (exact symbol):** add flower branches in `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` and flower keys in `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES`. **Positive regression:** a hot flower block grades below a cool control while the oilseed rule still applies. **Negative:** both flower controls grade identically.

## MX-07 — Low — no dedicated flower NAV line (new)

**source-verified.** `engine/state/nav.ts`, `engine/scoring.ts#scoreFarmRun` and `engine/scoring-nav-helpers.ts#lotNavLines` have no flower/bunch NAV bucket; flower lots are valued through the generic `inventory` bucket. Per-enterprise margin is available only as an observation view (`engine/flower-enterprise.ts#flowerEnterpriseBudget`, `:72`), not as a separately reportable NAV line, so the two enterprises cannot be read apart on the balance sheet.

**Fix (exact symbol):** add a flower NAV line in `src/farmbench/engine/scoring.ts#lotNavLines`/NAV assembly keyed on `flower-contract.ts#isFlowerLot`. **Positive regression:** a mixed run reports non-zero flower and oilseed NAV lines that sum to total inventory. **Negative:** only one generic inventory line is reported.

## AUD-01 — Low — stale prompt premise (not a source defect)

**source-verified / committed-artifact.** `FLOWER_CROP_IDS` (`catalog/schemas.ts:68`), distinct oilseed `sunflower` id with `lb` price (`catalog/data/crops/sunflower.json`), `flower-contract.ts#isFlowerCropId` (`:67`), and `CHANGELOG.md:7` confirm both enterprises. Prior reports are **historical** leads only.

**Fix (exact symbol):** regenerate the premise of the scenario prompt (out of scope here); keep `lat.md/flowers.md` as the map. **Positive:** source scan resolves both flower ids and the oilseed id. **Negative:** pre-flower commit resolves none.
