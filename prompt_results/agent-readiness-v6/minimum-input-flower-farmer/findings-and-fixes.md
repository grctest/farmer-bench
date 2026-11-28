# Findings and fixes — The minimum-input flower farmer (low-cost cut-stem min/max)

Re-run against current source on 2026-11-28. Audit control: seed **1** (recorded, **not executed**); ruleset **`standard`**; opening scenario **`standard`**; opening state canonical `buildStartingState`; horizon **365 days / 1460 ticks**. No dispatcher probe or live model provider (no operator authorization) — runtime **not runtime-probed**. Economic viability is separate and **not verifiable** from source alone. Labels: **source-verified**, **committed-artifact**, **historical**. No fix was applied during this audit.

## Resolved in current source (now-fixed / do not re-report) — source-verified

- **AUD-03 — FIXED.** `sell_direct` calls `buyerStandingBlock(state, channelId)` before pricing (`tools/registry/market-channels.ts:359-370`); a blacklisted buyer is rejected. Do not re-report.
- **HI-04 — FIXED.** Both flower ids are in `TRANSPLANT_CROPS` (`engine/transplants.ts`), so plugs are a live establishment route (relevant to the margin comparison).
- Prompt premise (no flower crop/unit/channel) is false in current source — see AUD-01.

## AUD-01 — High — stale premise, not a source defect

**source-verified.** `FLOWER_CROP_IDS` (`catalog/schemas.ts:68`) contains `cut_flowers` and `sunflower_flowers`; `flower-contract.ts` fixes the `bunch` unit and grade ladder; `markets.json` defines `florist_direct`. `CHANGELOG.md:7` records the enterprise (**committed-artifact**). Prior reports are **historical** leads only.

**Fix (exact symbol):** regenerate the premise of `prompts/scenario-prompts/92-99-*.md` (out of scope here); keep `lat.md/flowers.md` as the map. **Positive:** source scan resolves every cited flower symbol. **Negative:** pre-flower commit resolves none.

## AUD-02 — Medium — flowering heat rule has no flower branch

**source-verified.** `floweringHeatGroup` (`engine/crop-zones.ts:1338-1372`) has no flower branch; `FLOWERING_HEAT_RULES` (`engine/timing-curves.ts:595`) has no flower key. Withheld-input/heat stress reaches grade only through generic quality weights.

**Fix (exact symbol):** add flower branches in `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` and keys in `engine/timing-curves.ts#FLOWERING_HEAT_RULES`. **Positive:** hot bloom lowers grade/price vs cool control at same seed. **Negative:** no change.

## MI-04 — Medium — no per-cut hand-labour charge

**source-verified.** `applyFlowerHarvestCompletion` (`engine/crop-completion.ts:1250-1435`) stamps lot value with `workerSkillFactor(state, order.operatorId)` (`:1363`) but posts no labour ledger line and charges no per-stem/per-bunch rate. Crew skill/fatigue changes lot *value*; saved input spend and hand-cut *cost* are not reconciled at the cut boundary. Payroll is a separate `pay_payroll` seam.

**Fix (exact symbol):** add a cut-labour cost basis in `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`, derived from owner hours / `workerSkillFactor`, posted once per cut. **Positive:** two equal cuts with different owner-hour inputs differ in posted cash. **Negative:** identical cash, proving the charge is absent.

## MI-05 — Medium — no explicit no-cooler holding mode

**source-verified.** `hold_flowers` (`tools/registry/storage.ts:1034`) is optional; `advanceFlowerQuality` (`engine/flower-quality.ts:134-179`) decays from a default 12°C/70% RH when no holding profile exists. There is no `holdingMode`/`no_cooler` variant or grade-degradation rule keyed to skipped inputs beyond the generic overlay — so the shoestring "no cooler" path is implicit, not a first-class choice.

**Fix (exact symbol):** add a `holdingMode` field with a `no_cooler` branch in `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality` and expose it in `tools/registry/storage.ts#holdFlowers`. **Positive:** unheld lot decays faster than held control at same seed. **Negative:** identical decay, proving the mode is unwired.

## MI-06 — High — no cull outlet for low-grade bunches

**source-verified.** `FLOWER_GRADES` includes `cull`, but no channel in `markets.json` accepts `cull` (`isCullChannel` false everywhere). A minimum-input strategy that accepts lower grade cannot liquidate cull bunches; `lat.md/flowers.md:43,47` advertises a `flower_cull` channel that does not exist.

**Fix (exact symbol):** add a `flower_cull` channel (`accepted_grades:['cull']`, `capacity_unit:'bunch'`, negative premium) in `catalog/data/markets/markets.json`. **Positive:** a cull bunch sells once. **Negative:** cull bunch is rejected (current behavior).
