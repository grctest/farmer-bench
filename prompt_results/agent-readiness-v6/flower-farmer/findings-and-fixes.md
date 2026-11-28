# Findings and fixes — The cut-flower farmer (annual repeat-cut bunch enterprise)

Re-run against current source on 2026-11-28. Audit control: seed **1** (recorded, **not executed**); ruleset **`standard`** (default, `README.md:13`; `realism_v1` is opt-in for zones, `README.md:14`); opening scenario **`standard`** (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); opening state is canonical `buildStartingState` with farm/machinery/storage domains active; horizon **365 days / 1460 ticks**. No fixed-seed dispatcher probe and no live model provider were run (no operator authorization): every runtime claim is **not runtime-probed**. Economic viability is reported separately and is **not verifiable** from source-only evidence.

Findings are ranked Critical / High / Medium / Low exactly as the prompt defines. No fix below was applied during this audit. Every material claim is labelled **source-verified**, **committed-artifact** or **historical**.

## Resolved in current source (now-fixed / do not re-report) — source-verified

The prior (2026-11-27) flower audit reported these as open. Current source closes them; do not re-report them as gaps.

- **AUD-03 (was Medium) — FIXED.** `sell_direct` now calls `buyerStandingBlock(state, channelId)` before any price/capacity logic (`src/farmbench/tools/registry/market-channels.ts:359-370`) and returns the standing block code with an enabling tool. A blacklisted florist buyer is rejected structurally. Evidence: **source-verified**.
- **HI-04 (was High, in high-input folder) — FIXED.** `TRANSPLANT_CROPS` now contains both `cut_flowers` and `sunflower_flowers` profiles (`src/farmbench/engine/transplants.ts`). Evidence: **source-verified**.

Also resolved: the prompt's blanket premise ("no flower crop id, no stem/bunch unit, no florist channel, no cut-flower tool") is false in current source — see AUD-01.

## AUD-01 — High — the prompt premise is stale, not the source

**source-verified.** The prompt and older audit folders assert there is no flower enterprise. Current source implements it end-to-end: `FLOWER_CROP_IDS = ['cut_flowers','sunflower_flowers']` (`catalog/schemas.ts:68`), both in `CROP_IDS` (`catalog/crops.ts:219`); `engine/flower-contract.ts` owns `isFlowerCropId`, `isFlowerLot`, `FLOWER_SALE_UNIT='bunch'`, `FLOWER_GRADES`, cut-window and cut-count gates; `engine/flower-quality.ts` owns grade and Night decay; `engine/crop-completion.ts#applyFlowerHarvestCompletion` is the single settlement site; `catalog/data/markets/markets.json` defines the `florist_direct` channel. `CHANGELOG.md:7` records the addition (**committed-artifact**). Honoring the prompt's "do not cite hypothetical symbols" rule, every flower symbol cited here exists in the tree. Prior reports are used only as **historical** leads.

**Fix (exact symbol):** regenerate the premise of `prompts/scenario-prompts/92-99-*.md` and supersede the dated v6 folders; keep `lat.md/flowers.md` as the design map. (Prompt files are out of scope for this re-run, so this remains a proposed fix.)

**Positive regression:** a source scan resolves every cited flower symbol and finds `florist_direct` in `markets.json`. **Negative regression:** a scan of the pre-flower commit resolves none and the "Not functional" verdict is correct there.

## AUD-02 — Medium — flowering heat rule has no flower branch

**source-verified.** `floweringHeatGroup` (`engine/crop-zones.ts:1338-1372`) branches only on corn/soybean/sorghum/sunflower/pumpkin/canola/small-grain and returns `undefined` for either flower id; `FLOWERING_HEAT_RULES` (`engine/timing-curves.ts:595`) has no flower key. Flower heat pressure reaches quality only through the generic sensitivity weights in `engine/phenology.ts` and `dailyQualityProduct`, not through the dedicated flowering-heat gate. Intended effect (hot bloom lowers grade/price) is therefore only partially realized.

**Fix (exact symbol):** add flower branches in `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` and flower keys in `engine/timing-curves.ts#FLOWERING_HEAT_RULES`, then feed the result into `engine/flower-quality.ts#flowerHarvestGrade`.

**Positive regression:** a hot flowering window on `cut_flowers` lowers graded price versus a cool control at the same seed. **Negative regression:** grade and price are unchanged, proving the gate is dead.

## FF-03 — High — advertised cull-only flower outlet does not exist

**source-verified.** `lat.md/flowers.md:43,47` advertises a `flower_cull` channel that accepts only `cull` bunches at a -60% price. `catalog/data/markets/markets.json` contains only `spot_elevator`, `coop_contract`, `direct_local`, `direct_csa`, `florist_direct`, `oil_crush`, `food_hub` — no cull channel. `isCullChannel` (`engine/direct-channels.ts:76`) is true only when a channel's `accepted_grades` includes `cull`; no channel does, so cull bunches from `FLOWER_GRADES` (`flower-contract.ts:33`) have no live outlet and cannot be liquidated. Design doc drift plus an economically material gap.

**Fix (exact symbol):** add a `flower_cull` channel with `accepted_grades: ['cull']`, `capacity_unit: 'bunch'` and a negative premium to `catalog/data/markets/markets.json`, and keep `lat.md/flowers.md` in sync.

**Positive regression:** a cull bunch sells once through `flower_cull` and posts cash. **Negative regression:** a cull bunch is rejected with no enabled outlet (current behavior).

## FF-04 — Medium — no dedicated flower cooler asset or holding invariant

**source-verified.** `hold_flowers` (`tools/registry/storage.ts:1034-1075`) validates ornamental/bunch lots but applies catalog handling defaults; there is no cooler-capacity state or flower-specific holding invariant. `engine/state/invariants-extra.ts#assertHistoryAndGradedLots` has no flower branch, though generic lot value still enters NAV.

**Fix (exact symbol):** add an ornamental-holding state field/invariant in `engine/state/invariants-extra.ts` and an explicit cooler-capacity check in `tools/registry/storage.ts#holdFlowers` if cooler scarcity is intended.

**Positive regression:** a flower lot held without a cooler shows a persisted holding profile and survives invariants. **Negative regression:** a lot with no cooler and no holding profile is rejected with a named enabling tool.

## FF-05 — Low — no separate flower NAV bucket

**source-verified.** `engine/state/nav.ts` has no flower line; `engine/scoring.ts:540-542` counts flower lots in the generic `inventory` bucket via `lotNavLines`. Adequate for valuation, not separately reportable.

**Fix (exact symbol):** add a flower lot NAV line in `engine/scoring-nav-helpers.ts#lotNavLines` keyed on `FLOWER_HANDLING_CLASS` + `FLOWER_SALE_UNIT`.

**Positive regression:** a flower-only run reports a non-zero flower NAV line. **Negative regression:** a flower-only run reports zero outside generic inventory.
