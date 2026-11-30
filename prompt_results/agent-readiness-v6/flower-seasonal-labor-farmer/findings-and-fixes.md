# Findings and fixes — The flower seasonal-labor farmer (renewed analysis, 2026-11-30 current-source trace)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime provider, dispatcher probe, or `bun test` run. All claims **source-verified** against current `src/farmbench`; catalog/reference artifacts are labelled **committed-artifact**. No fix was applied.

## Resolved since the prior audit

- **SL-04 — RESOLVED.** `applyFlowerHarvestCompletion` posts a `Flower cut labour` `labor`/`cash` line sized by `handHarvestLabourRequirementForCrop` / `workerSkillFactor` (`engine/crop-completion.ts`).
- **SL-06 — RESOLVED.** `flower_cull` accepts cull bunches from rushed cuts.
- **AUD-03 — RESOLVED.** `buyerStandingBlock` before pricing.

## Still open

### SL-05 — Medium — florist delivery not bound to cutting-crew availability (half-resolved)

**source-verified.** A recurring florist programme with delivery slots, premium, grade gate and priced shortfall exists (`engine/specialty-contracts.ts`), but `setStandingDuty` (`engine/workforce.ts:296`) accepts only generic `CareTask` values (care/spray). No seam binds a booked florist window to cutter availability, so a shortfall is priced from committed quantity, not crew capacity.

**Fix (exact symbol):** add a flower-cut standing duty in `src/farmbench/engine/workforce.ts#setStandingDuty` and link it to `FLORIST_PROGRAMME_ID` delivery slots in `src/farmbench/tools/registry/markets-specialty.ts`.

**Positive regression:** a booked slot with an under-crewed cutting duty emits a priced shortfall alert before settlement; **Negative regression:** a short cutting crew settles the full contract with no crew-linked alert (current behavior).

### AUD-02 — Medium — flowering heat rule has no flower branch

**source-verified.** `floweringHeatGroup` (`engine/crop-zones.ts:1391-1414`) branches only on corn/soybean/sorghum/sunflower/pumpkin/canola/small-grain and returns `undefined` for either flower id; `FLOWERING_HEAT_RULES` has no flower key. Hot bloom reaches grade only through generic sensitivity weights.

**Fix (exact symbol):** add flower branches in `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` and flower keys in `FLOWERING_HEAT_RULES`, then feed `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`.

**Positive regression:** a hot flowering window on `cut_flowers` lowers graded price versus a cool control at seed 1; **Negative regression:** grade and price are unchanged, proving the gate is dead.

## Premise / evidence note

AUD-01 (Low, premise drift, not a source defect): `FLOWER_CROP_IDS`, `flower-contract.ts`, the flower cooler asset and `CHANGELOG.md` confirm the enterprise is implemented; the fix is to regenerate the prompt premise (out of scope here), not source. Positive: a source scan resolves every cited flower symbol; negative: a pre-flower commit resolves none.
