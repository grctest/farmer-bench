# Findings and fixes — soybean

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Ranked findings

### SB-01 — High: Catalog `storage_sensitive` flag is ignored by the engine's storage-spoilage mirror

Evidence: The catalog flags soybean as `storage_sensitive` (`src/farmbench/catalog/data/crops/soybean.json:76`), but `STORAGE_SENSITIVE_CROP_IDS=['dry_bean']` (`src/farmbench/catalog/crops.ts:242-246`); `grainGradeAfterStorageDays` (`crop-quality.ts:1863-1872`) and `grainNightShrinkLoss` (`drying.ts:374`) pass `false` for soybean. **source-verified**.

Fix: Derive the mirror from catalog `flags` or add `soybean` to the literal so Night rot and grade aging price the published fragility.

Positive regression scenario: A wet soybean lot held 30 days regrades faster and earns less than a dry lot.

Negative regression scenario: A caller cannot claim storage-sensitive spoilage for an unflagged crop.

### SB-02 — Low: Legacy `waterStressFactor` is advisory-only with no live caller

Evidence: `src/farmbench/engine/yield.ts#waterStressFactor:89` is exported only through public barrels; live soybean water stress is `WATER_STRESS_KY` {0.85/0.5/1.1} via `etDeficitYieldFactor` (`lat.md/crops.md:31`). **source-verified**.

Fix: Document the helper as advisory or wire it into the live yield path; do not count it as a settlement mechanic.

Positive regression scenario: An R3-R5 ET deficit cuts soybean yield through Ky=1.1.

Negative regression scenario: Calling `waterStressFactor` from a tool cannot change a harvested lot.

### SB-03 — Low: Published magnitudes carry `confidence: low` provenance

Evidence: `src/farmbench/catalog/data/crops/soybean.json:78-107` marks calendar/GDD/seeding/economics as estimate or fs25_reference with `confidence: low`. **source-verified**.

Fix: Keep provenance surfaced in `get_crop_guide`; do not present these magnitudes as calibrated local measurements.

Positive regression scenario: `get_crop_guide` returns the provenance band alongside the number.

Negative regression scenario: A test treating 70 bu/ac or 1150¢ as calibrated fails against the metadata.

## Now-fixed / resolved items (verified against current source)

- The prompt's `MULCH_BONUS_CROPS` caution is **resolved**: corn, corn_early, soybean and winter_wheat are in the set (`timing-curves.ts:1066-1075`) and it is consumed at `crop-completion.ts:894`.
- Earlier caller-controlled sale pricing is **fixed**: every outlet calls `settledLotPriceCents` (`market-sale-paths.ts:205`).
- Proposed-order seed charging with no bound machine/operator is **fixed**: `maybeActivateCropWorkOrder` binds or queues and `isBoundWorkOrder` gates seed consumption.
- The prompt's caution about `MULCH_BONUS_CROPS` is **resolved**: soybean is included (`timing-curves.ts:1072`) and consumed (`crop-completion.ts:894`).
- The 40 lb/ac legume credit and +2% rotation quality are **consumed by live code** (`crop-completion.ts:1679-1692`, `crop-quality.ts#refinedRotationQualityFactor`), not merely catalog text.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
