# Findings and fixes — The flower seasonal-labor farmer

Re-run against current source on 2026-11-29. Control: seed **1** (recorded, not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, horizon **365 days / 1460 ticks**; runtime **not runtime-probed**. Labels: source-verified / committed-artifact / historical. Economics reported separately and not verifiable from source. No fix applied during this audit.

## Resolved in current source (now-fixed / do not re-report) — source-verified

- **SL-04 — FIXED.** `applyFlowerHarvestCompletion` posts a `Flower cut labour (…)` ledger line debiting `labor` / crediting `cash` (`engine/crop-completion.ts:1359-1399`), sized by `handHarvestLabourRequirementForCrop` and divided by `workerSkillFactor`. Crew skill/fatigue therefore changes both cut value and a real per-cut cash charge. (`postFlowerCutLabour` in `engine/labor.ts:195` has no caller — a doc-helper drift only; the live posting is inline.)
- **SL-06 — FIXED.** `flower_cull` channel (`markets.json:108-122`) accepts cull bunches from rushed cuts.
- **AUD-03 — FIXED.** `buyerStandingBlock(state, channelId)` before pricing (`market-channels.ts:359`).

## SL-05 — Medium — florist delivery exists but is not bound to cutting-crew availability (partially resolved)

**source-verified.** A recurring florist programme now exists with published delivery slots, per-bunch premium, grade gate and priced shortfall (`engine/specialty-contracts.ts:933-966`; `specialtyShortfallCents` `:1036`; `markets-specialty.ts:1380-1409,1598-1599`). However `setStandingDuty` (`engine/workforce.ts:296-366`) only accepts generic `CareTask` values (care/spray), and `reserveHoursForState` (`:851`) reserves generic hours. No seam binds a booked florist delivery window to cutter availability, so an under-crewed cutting day cannot emit a priced delivery miss tied to cutting; the shortfall is priced from committed quantity, not crew capacity. The prior "no florist delivery commitment" finding is half-resolved.

**Fix (exact symbol):** add a flower-cut standing duty in `src/farmbench/engine/workforce.ts#setStandingDuty` and link it to `FLORIST_PROGRAMME_ID` delivery slots in `src/farmbench/tools/registry/markets-specialty.ts`. **Positive regression:** a booked florist slot with an under-crewed cutting duty emits a priced shortfall alert before settlement. **Negative:** a short cutting crew settles the full contract with no crew-linked alert (current behavior).

## AUD-02 — Medium — flowering heat rule has no flower branch (still reproduces)

**source-verified.** `floweringHeatGroup` (`engine/crop-zones.ts:1343-1377`) and `FLOWERING_HEAT_RULES` (`engine/timing-curves.ts:595-653`) have no flower key, so the bloom peak that sets cutting demand is only generically heat-modelled.

**Fix (exact symbol):** add flower branches in `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` and keys in `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES`. **Positive regression:** hot bloom lowers flower grade/price. **Negative:** unchanged.

## AUD-01 — Low — stale prompt premise (not a source defect)

**source-verified / committed-artifact.** `FLOWER_CROP_IDS` (`catalog/schemas.ts:68`), the inline per-cut labour posting (`crop-completion.ts:1359-1399`), and `CHANGELOG.md:7` confirm the enterprise; `lat.md/machinery-labor.md` and `lat.md/flowers.md:47` are the maps. Prior reports are **historical** leads only.

**Fix (exact symbol):** regenerate the premise of the scenario prompt (out of scope here). **Positive:** source scan resolves every cited flower/labor symbol. **Negative:** pre-flower commit resolves none.
