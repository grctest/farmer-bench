# Findings and fixes — The high-input premium flower farmer

Re-run against current source on 2026-11-28. Audit control: seed **1** (recorded, **not executed**); ruleset **`standard`**; opening scenario **`standard`**; horizon **365 days / 1460 ticks**. No dispatcher probe or live provider (no authorization) — runtime **not runtime-probed**. Labels: **source-verified**, **committed-artifact**, **historical**. Economics reported separately and **not verifiable** from source alone. No fix applied during this audit.

## Resolved in current source (now-fixed / do not re-report) — source-verified

- **HI-04 — FIXED.** `TRANSPLANT_CROPS` (`src/farmbench/engine/transplants.ts`) now contains `cut_flowers` and `sunflower_flowers` profiles (cell cost, days-to-ready, establishment bonus), and `useTransplantBatch` is wired through `registry/crop-animal-expansion.ts`. The premium plug/transplant establishment route is live. Do not re-report.
- **AUD-03 — FIXED.** `sell_direct` now calls `buyerStandingBlock(state, channelId)` before pricing (`tools/registry/market-channels.ts:359-370`). Do not re-report.
- Prompt premise (no flower enterprise) is false in current source — see AUD-01.

## AUD-01 — High — stale premise, not a source defect

**source-verified.** `FLOWER_CROP_IDS` (`catalog/schemas.ts:68`), `flower-contract.ts` grade/unit gates, `markets.json` `florist_direct`, and `CHANGELOG.md:7` (**committed-artifact**) all confirm the flower enterprise exists. Prior reports are **historical** leads.

**Fix (exact symbol):** regenerate the premise of `prompts/scenario-prompts/92-99-*.md` (out of scope here); keep `lat.md/flowers.md` as the map. **Positive:** source scan resolves every cited flower symbol. **Negative:** pre-flower commit resolves none.

## AUD-02 — Medium — flowering heat rule has no flower branch

**source-verified.** `floweringHeatGroup` (`engine/crop-zones.ts:1338-1372`) has no flower branch; `FLOWERING_HEAT_RULES` (`engine/timing-curves.ts:595`) has no flower key. Paid climate inputs reach flower grade only through generic sensitivity weights.

**Fix (exact symbol):** add flower branches in `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` and keys in `engine/timing-curves.ts#FLOWERING_HEAT_RULES`. **Positive:** a hot bloom lowers graded price vs cool control. **Negative:** unchanged grade/price.

## HI-05 — Medium — no flower-specific pollination contract

**source-verified.** `POLLINATION_EFFECT_SENSITIVITY` (`engine/bees.ts:490`) already carries flower ids (`cut_flowers`, `sunflower_flowers` at `:529-530`) with generic weights, but there is no flower-only pollination seam: `apiaryBloomActive` (`:562`) and `bloomSprayHiveRisk` (`:549`) have no flower branch, and `engine/apiary-gates.ts` has no flower/`flowering` gate. The premium persona's rented bloom hives reach yield only through the generic factor; a flower-specific contract/grade effect is absent.

**Fix (exact symbol):** add a flower pollination seam in `src/farmbench/engine/bees.ts` keyed on `FLOWER_CROP_IDS` and `stage === 'flowering'`, plus a matching gate in `engine/apiary-gates.ts`. **Positive:** a rented hive on a flowering flower field changes stem grade/quantity vs an unpollinated control. **Negative:** no change.

## HI-06 — High — no cull outlet for premium-graded rejects

**source-verified.** `FLOWER_GRADES` includes `cull`; no channel in `markets.json` accepts it (`isCullChannel` false everywhere). Premium cutting that produces cull stems cannot liquidate them, and `lat.md/flowers.md:43,47` advertises a nonexistent `flower_cull` channel.

**Fix (exact symbol):** add a `flower_cull` channel in `catalog/data/markets/markets.json` with `accepted_grades:['cull']` and `capacity_unit:'bunch'`. **Positive:** cull bunch sells once. **Negative:** cull bunch rejected (current behavior).
