# Findings and fixes — The cut-flower farmer (v6 re-run, 2026-11-29)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime probe. Findings are ranked Critical / High / Medium / Low per the prompt. No fix below was applied. Material claims are **source-verified**, **committed-artifact** or **historical**.

## Resolved in current source (now-fixed / do not re-report) — source-verified

The prior (2026-11-28) flower re-run reported these as open; current source closes them:

- **FF-03 (was High) — FIXED.** `flower_cull` now exists in `catalog/data/markets/markets.json:108-122` with `accepted_grades:['cull']`, `capacity_unit:'bunch'`, -60% premium, 900 bunches/day (**source-verified / committed-artifact**). Cull bunches have a live liquidation outlet.
- **FF-04 (was Medium) — FIXED.** A buildable `flower_cooler` asset gates holding: `flowerCoolingGate`/`flowerCoolerCapacityGate` (`engine/infrastructure-assets.ts:305,379`) are called by `holdFlowers` (`tools/registry/storage.ts:1073`) with `COOLING_REQUIRED`/`COOLER_FULL`; flower cut and quality invariants exist (`invariants.ts:999`, `invariants-sensing-marketing-water.ts:195`) (**source-verified**).
- **AUD-03 (was Medium) — FIXED.** `sell_direct` calls `buyerStandingBlock` before price/capacity (`tools/registry/market-channels.ts:359-370`) (**source-verified**).
- **HI-04 (was High) — FIXED.** Both flower ids are in `TRANSPLANT_CROPS` (`engine/transplants.ts`) (**source-verified**).

## AUD-01 — High — the prompt premise is stale, not the source

**source-verified.** The prompt (§4) and older audit folders assert there is no flower enterprise. Current source implements it end-to-end: `FLOWER_CROP_IDS = ['cut_flowers','sunflower_flowers']` (`catalog/schemas.ts:68`), both in `CROP_IDS`; `engine/flower-contract.ts` owns `isFlowerCropId`, `FLOWER_SALE_UNIT='bunch'`, `FLOWER_GRADES`, cut-window/count gates; `flower-quality.ts` owns grade and Night decay; `flower-enterprise.ts` owns per-cut budget/observation; `crop-completion.ts#applyFlowerHarvestCompletion` is the single settlement site; `markets.json` defines `florist_direct` and `flower_cull`. `CHANGELOG.md:7` records the addition (**committed-artifact**). Every cited flower symbol exists, so the prompt's "do not cite hypothetical symbols" rule is honored.

**Fix (exact symbol):** supersede the premise in `prompts/scenario-prompts/92-*.md` and the dated v6 folders; keep `lat.md/flowers.md` as the design map. (Prompts are out of scope for this re-run, so this remains a proposed fix.) **Positive regression:** a source scan resolves every cited flower symbol and finds both channels. **Negative regression:** a scan of the pre-flower commit resolves none and the "Not functional" verdict was correct there.

## AUD-02 — Medium — flowering heat rule has no flower branch

**source-verified.** `floweringHeatGroup` (`engine/crop-zones.ts:1343-1377`) branches only on corn/soybean/sorghum/sunflower/pumpkin/canola/small-grain and returns `undefined` for either flower id; `FLOWERING_HEAT_RULES` (`engine/timing-curves.ts`) has no flower key. The live consumer (`agronomy.ts:1281-1305`) only accrues flowering hot days when `heatGroup` is defined, so flower hot-bloom pressure reaches quality through generic sensitivity weights and `yield.ts:208-209` water sensitivity, not the dedicated flowering-heat gate. Intended effect (hot bloom lowers grade/price via the calibrated heat rule) is only partially realized.

**Fix (exact symbol):** add flower branches in `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` and flower keys in `engine/timing-curves.ts#FLOWERING_HEAT_RULES`, then feed the result into `engine/flower-quality.ts#flowerHarvestGrade`. **Positive regression:** a hot flowering window on `cut_flowers` lowers graded price versus a cool control at the same seed. **Negative regression:** grade and price are unchanged, proving the gate is dead.

## FF-05 — Low — no separate flower NAV bucket

**source-verified.** `engine/state/nav.ts` and `engine/scoring-nav-helpers.ts` have no flower line; `engine/scoring.ts:1490` counts flower lots in the generic `inventory` bucket via `lotNavLines`. Adequate for valuation (the enterprise is scored), but not separately reportable as a flower line.

**Fix (exact symbol):** add a flower lot NAV line in `src/farmbench/engine/scoring-nav-helpers.ts#lotNavLines` keyed on `FLOWER_HANDLING_CLASS` + `FLOWER_SALE_UNIT`. **Positive regression:** a flower-only run reports a non-zero flower NAV line. **Negative regression:** a flower-only run reports zero outside generic inventory.

## Status changes versus the prior (2026-11-28) flower re-run

| Prior finding | Status now | Evidence |
|---|---|---|
| FF-03 no cull outlet | **FIXED — removed from open set** | source-verified / committed-artifact (`markets.json:108`) |
| FF-04 no cooler/holding invariant | **FIXED — removed** | source-verified (`infrastructure-assets.ts:305`, `storage.ts:1073`) |
| AUD-01 premise stale | still open (proposed prompt fix) | source-verified |
| AUD-02 flowering heat no flower branch | still open | source-verified (`crop-zones.ts:1343`) |
| FF-05 no flower NAV bucket | still open | source-verified (`scoring.ts:1490`) |
