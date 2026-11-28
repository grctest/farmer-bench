# Findings and fixes — The flower seasonal-labor farmer (peak cutting crew)

Re-run against current source on 2026-11-28. Audit control: seed **1** (recorded, **not executed**); ruleset **`standard`**; opening scenario **`standard`**; horizon **365 days / 1460 ticks**. No probe or live provider (no authorization) — runtime **not runtime-probed**. Labels: **source-verified**, **committed-artifact**, **historical**. Economics separate and **not verifiable**. No fix applied during this audit.

## Resolved in current source (now-fixed / do not re-report) — source-verified

- **AUD-03 — FIXED.** `sell_direct` calls `buyerStandingBlock(state, channelId)` before pricing (`tools/registry/market-channels.ts:359-370`). Do not re-report.
- Prompt premise (no flower enterprise) is false in current source — see AUD-01.

## AUD-01 — High — stale premise, not a source defect

**source-verified.** `FLOWER_CROP_IDS` (`catalog/schemas.ts:68`), `flower-contract.ts`, `markets.json` `florist_direct`, `CHANGELOG.md:7` (**committed-artifact**) confirm the enterprise; `lat.md/flowers.md` is the map. Prior reports are **historical**.

**Fix (exact symbol):** regenerate the premise of `prompts/scenario-prompts/92-99-*.md` (out of scope here). **Positive:** source scan resolves every cited flower symbol. **Negative:** pre-flower commit resolves none.

## AUD-02 — Medium — flowering heat rule has no flower branch

**source-verified.** `floweringHeatGroup` (`engine/crop-zones.ts:1338-1372`) and `FLOWERING_HEAT_RULES` (`engine/timing-curves.ts:595`) have no flower branch/key, so the bloom peak that sets cutting demand is only generically heat-modelled.

**Fix (exact symbol):** add flower branches in `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` and keys in `engine/timing-curves.ts#FLOWERING_HEAT_RULES`. **Positive:** hot bloom lowers flower grade/price. **Negative:** unchanged.

## SL-04 — High — no flower cutting task or per-cut labour charge

**source-verified.** `applyFlowerHarvestCompletion` (`engine/crop-completion.ts:1250-1435`) stamps lot value with `workerSkillFactor(state, order.operatorId)` (`:1363`) — so `performanceScore`, skill and fatigue are economically visible at settlement — but posts no labour ledger line and charges no per-stem/per-bunch rate. There is no flower-specific cutting work-order task; payroll is a separate `pay_payroll` seam. The persona's core claim that each cut carries a real labour charge is therefore only half true.

**Fix (exact symbol):** add a flower-cutting task in `src/farmbench/tools/registry-work-order-harvest.ts`, bind a qualified worker via `bindRunnableCropWorkOrder`, and post a per-bunch labour charge in `engine/crop-completion.ts#applyFlowerHarvestCompletion`. **Positive:** a fatigued crew both lowers graded lot value and posts a higher per-cut labour charge. **Negative:** crew fatigue changes lot value but no labour line posts.

## SL-05 — Medium — no florist delivery commitment tied to a cutting crew

**source-verified.** `FLORIST_PROGRAMME_ID` (`engine/specialty-contracts.ts`) has delivery slots and priced shortfall, but `setStandingDuty` (`engine/workforce.ts`) reserves generic care/spray duties, not a cut crew. `reserveHoursForState` reserves generic hours; no seam binds a booked florist window to cutter availability, so a short crew cannot emit a priced delivery miss tied to cutting.

**Fix (exact symbol):** add a flower-cut standing duty in `src/farmbench/engine/workforce.ts#setStandingDuty` and link it to `FLORIST_PROGRAMME_ID` delivery slots in `tools/registry/markets-specialty.ts`. **Positive:** a booked florist slot with an under-crewed cutting duty emits a priced shortfall alert before settlement. **Negative:** a short cutting crew settles the full contract with no alert.

## SL-06 — High — no cull outlet for crew-cut rejects

**source-verified.** No channel in `markets.json` accepts `cull`; `lat.md/flowers.md:43,47` advertises a nonexistent `flower_cull` channel. Cull stems from a rushed/under-crewed cut have no live outlet.

**Fix (exact symbol):** add a `flower_cull` bunch channel in `catalog/data/markets/markets.json`. **Positive:** cull bunch sells once. **Negative:** rejected (current behavior).
