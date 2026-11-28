# Findings and fixes — corn (field)

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Ranked findings

### CR-01 — High: Catalog `storage_sensitive` flag is ignored by the engine's storage-spoilage mirror

Evidence: The catalog flags corn as `storage_sensitive` (`src/farmbench/catalog/data/crops/corn.json:72`), but `isStorageSensitiveCrop` is a hard-coded literal `['dry_bean']` (`src/farmbench/catalog/crops.ts:242-246`). `grainGradeAfterStorageDays` (`src/farmbench/engine/crop-quality.ts:1863-1872`, 1.5× effective days) and `grainNightShrinkLoss` (`src/farmbench/engine/drying.ts:374`) therefore pass `false` for corn. **source-verified**.

Fix: Derive `STORAGE_SENSITIVE_CROP_IDS` from each catalog row's `flags` (or extend the literal with corn) so the published flag reaches Night rot and grade aging.

Positive regression scenario: A wet corn lot held 30 days regrades faster and earns less than a dry lot at the same sale path.

Negative regression scenario: A caller cannot claim storage-sensitive spoilage for a crop whose catalog has no such flag; the dry-bean path stays unchanged.

### CR-03 — Low: Legacy `waterStressFactor` and `lodgingLossFactor` are advisory-only with no live caller

Evidence: `src/farmbench/engine/yield.ts#waterStressFactor:89` is exported only through public barrels; `src/farmbench/engine/timing-curves.ts#lodgingLossFactor:694` is used only in `src/farmbench/validity/metamorphic.ts:120`. Live stress is `WATER_STRESS_KY`/`etDeficitYieldFactor` and `lodgingStressFactor` (`lat.md/crops.md:31`). **source-verified**.

Fix: Document these helpers as advisory in the prompt/design text, or wire them into the live yield path; do not count them as settlement mechanics.

Positive regression scenario: A dryland ET deficit at VT changes biological yield through the Ky table.

Negative regression scenario: Calling `waterStressFactor` from a tool cannot change a harvested lot.

### CR-08 — Low: Published magnitudes carry `confidence: low` provenance

Evidence: `src/farmbench/catalog/data/crops/corn.json:73-102` marks calendar/GDD/seeding/economics as `estimate` or `fs25_reference` with `confidence: low`. **source-verified**.

Fix: Keep provenance surfaced in `get_crop_guide`; do not present these magnitudes as calibrated local measurements.

Positive regression scenario: `get_crop_guide` returns the provenance band alongside the number.

Negative regression scenario: A test that treats the ceiling or price as a calibrated measurement fails against the published metadata.

## Now-fixed / resolved items (verified against current source)

- The prompt's `MULCH_BONUS_CROPS` caution is **resolved**: corn, corn_early, soybean and winter_wheat are in the set (`timing-curves.ts:1066-1075`) and it is consumed at `crop-completion.ts:894`.
- Earlier caller-controlled sale pricing is **fixed**: every outlet calls `settledLotPriceCents` (`market-sale-paths.ts:205`).
- Proposed-order seed charging with no bound machine/operator is **fixed**: `maybeActivateCropWorkOrder` binds or queues and `isBoundWorkOrder` gates seed consumption.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
