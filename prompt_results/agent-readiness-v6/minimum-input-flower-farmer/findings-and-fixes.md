# Findings and fixes — The minimum-input flower farmer (renewed analysis, 2026-11-30 current-source trace)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime provider, dispatcher probe, or `bun test` run. All claims **source-verified** against current `src/farmbench`; catalog/reference artifacts are labelled **committed-artifact**. No fix was applied.

## Resolved since the prior audit

- **MI-04 — RESOLVED.** `applyFlowerHarvestCompletion` (`engine/crop-completion.ts`) posts a `Flower cut labour` `labor`/`cash` line sized by `handHarvestLabourRequirementForCrop` and divided by `workerSkillFactor`.
- **MI-06 — RESOLVED.** `flower_cull` admits cull bunches (`markets.json`; `engine/direct-channels.ts#isCullChannel`).
- **AUD-03 — RESOLVED.** `buyerStandingBlock` runs before pricing (`tools/registry/market-channels.ts`).
- **HI-04 — RESOLVED.** Flower ids are in `TRANSPLANT_CROPS` (`engine/transplants.ts`).

## Still open

### MI-05 — Medium — no-cooler holding mode unreachable (half-resolved)

**source-verified.** `FlowerNightInput.holdingMode` and `NO_COOLER_TEMPERATURE_C/RH_PCT` exist and `advanceFlowerQuality` (`engine/flower-quality.ts`) branches on `no_cooler`, but the live call site (`engine/crop-quality.ts`) never passes `holdingMode`, and `holdFlowers` (`tools/registry/storage.ts`) requires a serviceable cooler via `flowerCoolingGate`. The decay variant is modeled but unreachable.

**Fix (exact symbol):** thread `holdingMode` from a public field/action in `src/farmbench/tools/registry/storage.ts#holdFlowers` through the persisted `storageQuality` consumed by `src/farmbench/engine/crop-quality.ts#advanceFlowerQuality`.

**Positive regression:** an unheld lot decays at 24 °C/55% RH and grades down faster than a held control; **Negative regression:** both decay identically because `holdingMode` is never set.

### AUD-02 — Medium — flowering heat rule has no flower branch

**source-verified.** `floweringHeatGroup` (`engine/crop-zones.ts:1391-1414`) branches only on corn/soybean/sorghum/sunflower/pumpkin/canola/small-grain and returns `undefined` for either flower id; `FLOWERING_HEAT_RULES` has no flower key. Hot bloom reaches grade only through generic sensitivity weights.

**Fix (exact symbol):** add flower branches in `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` and flower keys in `FLOWERING_HEAT_RULES`, then feed `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`.

**Positive regression:** a hot flowering window on `cut_flowers` lowers graded price versus a cool control at seed 1; **Negative regression:** grade and price are unchanged, proving the gate is dead.

## Premise / evidence note

AUD-01 (Low, premise drift, not a source defect): `FLOWER_CROP_IDS`, `flower-contract.ts`, the flower cooler asset and `CHANGELOG.md` confirm the enterprise is implemented; the fix is to regenerate the prompt premise (out of scope here), not source. Positive: a source scan resolves every cited flower symbol; negative: a pre-flower commit resolves none.
