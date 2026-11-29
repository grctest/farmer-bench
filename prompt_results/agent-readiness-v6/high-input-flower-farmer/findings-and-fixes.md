# Findings and fixes — The high-input premium flower farmer

Re-run against current source on 2026-11-29. Control: seed **1** (recorded, not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, horizon **365 days / 1460 ticks**; runtime **not runtime-probed**. Labels: source-verified / committed-artifact / historical. Economics reported separately and not verifiable from source. No fix applied during this audit.

## Resolved in current source (now-fixed / do not re-report) — source-verified

- **HI-05 — FIXED.** `CROP_POLLINATION` (`engine/bees.ts:514-536`) now carries `cut_flowers` and `sunflower_flowers` with hive density and sensitivity; `requiredHivesPerAcre`/`pollinationSensitivity` (`:539-546`) and `canonicalPollinationFactor` (`engine/agronomy-field-weather.ts:8`) make a placed hive change flower yield/quality. `bloomSprayHiveRisk` (`:554`) keys on `pollinationSensitivity(cropId) > 0`, so flowers are covered; `apiary-gates.ts#contractBloomSpray` (`:144`) is crop-agnostic and applies to flower fields. A separate `flowerPollinationContract` symbol is not required for the mechanic to be live.
- **HI-06 — FIXED.** `flower_cull` channel (`catalog/data/markets/markets.json:108-122`) accepts cull bunches; `isCullChannel` (`engine/direct-channels.ts:76`).
- **HI-04 — FIXED.** Flower ids in `TRANSPLANT_CROPS` (`engine/transplants.ts`), wired through `tools/registry/crop-animal-expansion.ts`.
- **AUD-03 — FIXED.** `buyerStandingBlock(state, channelId)` before pricing (`tools/registry/market-channels.ts:359`).

## AUD-02 — Medium — flowering heat rule has no flower branch (still reproduces)

**source-verified.** `floweringHeatGroup` (`engine/crop-zones.ts:1343-1377`) has no flower branch; `FLOWERING_HEAT_RULES` (`engine/timing-curves.ts:595-653`) has no flower key. Paid climate/vent/heat inputs reach flower grade only through generic sensitivity weights, so the audit cannot show a calibrated premium-grade response to tuned bloom climate.

**Fix (exact symbol):** add flower branches in `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` and flower keys in `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES`. **Positive regression:** a vented/ cooled bloom grades above an unmanaged hot bloom at the same seed. **Negative:** both grade identically, confirming the rule is unwired.

## AUD-01 — Low — stale prompt premise (not a source defect)

**source-verified / committed-artifact.** `FLOWER_CROP_IDS` (`catalog/schemas.ts:68`), `GRADE_DISCOUNTS`/`FLOWER_GRADES` premium grade ladder, the florist programme (`engine/specialty-contracts.ts:933-966`), the flower cooler asset (`engine/infrastructure-assets.ts:246,464`), and `CHANGELOG.md:7` confirm the implemented enterprise. Prior reports are **historical** leads only.

**Fix (exact symbol):** regenerate the premise of the scenario prompt (out of scope here); keep `lat.md/flowers.md` as the map. **Positive:** source scan resolves every cited premium-flower symbol. **Negative:** pre-flower commit resolves none.
