# Findings and fixes — corn (field) (re-run 3)

All findings were re-derived from the current `src/` tree. Evidence classes: **source-verified** = direct read of current symbol; **source-derived** = arithmetic/control-flow consequence of source, not executed; **committed-artifact** = dated file, not runtime proof; **historical** = prior-report pointer only; **runtime-probed** = fixed-seed dispatcher probe (none run). No runtime success is claimed.

## Current findings

| ID | Severity | Stages | Finding |
|---|---|---|---|
| CR-03 | Low | 4, 8 | Legacy `waterStressFactor` and `lodgingLossFactor` are advisory-only with no live settlement caller. |
| CR-08 | Low | 1 | Published magnitudes carry `confidence: low` provenance. |

### CR-03 — Legacy stress helpers are advisory-only (Low)

**Evidence (source-verified).** `src/farmbench/engine/yield.ts#waterStressFactor:89` is exported only through public barrels (`public/engine.ts:905`, `engine-production.ts:117`, `api-manifest.json:983`) with an alias `waterStress = waterStressFactor` (`yield.ts:175`); `timing-curves.ts#lodgingLossFactor:694` is used only in `validity/metamorphic.ts:120`. Live dryland stress is `WATER_STRESS_KY`/`etDeficitYieldFactor` and `lodgingStressFactor` (`lat.md/crops.md:31`). **source-verified**.

**Fix (exact file/symbol).** Document these two helpers as advisory in the prompt/design text, or wire them into the live yield path (`engine/yield.ts`, `engine/timing-curves.ts`); do not count them as settlement mechanics.

**Positive regression scenario.** A dryland ET deficit at VT changes biological yield through the `WATER_STRESS_KY` table.

**Negative regression scenario.** Calling `waterStressFactor` from a tool cannot change a harvested lot.

### CR-08 — Published magnitudes carry `confidence: low` provenance (Low)

**Evidence (source-verified).** `src/farmbench/catalog/data/crops/corn.json:73-102` marks calendar/GDD/seeding/economics magnitudes as `estimate` or `fs25_reference` with `confidence: low`. **source-verified**.

**Fix (exact file/symbol).** Keep provenance surfaced in `get_crop_guide`; do not present these magnitudes as calibrated local measurements.

**Positive regression scenario.** `get_crop_guide` returns the provenance band alongside the number.

**Negative regression scenario.** A test treating the ceiling or price as a calibrated measurement fails against the published metadata.

## Now-fixed / resolved items (no longer reproduce on current source)

### CR-01 — Catalog `storage_sensitive` flag ignored by the engine mirror — FIXED (High)

**Evidence (source-verified).** `catalog/crops.ts#STORAGE_SENSITIVE_CROP_IDS:250-261` now includes `corn` and `corn_early` (and nine other crops). `parseCropCatalog` enforces the mirror at `:133-140`, throwing if a row's `storage_sensitive` flag disagrees with the set. Live consumers `crop-quality.ts#isStorageSensitiveCrop` (:1201, :1227) and `market-system.ts#isStorageSensitiveCrop` (:132, :424) therefore apply the 1.5× effective-days multiplier for corn. The stale High finding no longer reproduces and is retained here as a labelled now-fixed item.

## Re-verified as functional (no finding)

- **Caller-controlled sale pricing fixed**: every outlet calls `market-sale-paths.ts#settledLotPriceCents:205`. **source-verified**.
- **Proposed-order seed charging fixed**: `maybeActivateCropWorkOrder` binds or queues and `isBoundWorkOrder` gates seed consumption.
- **`MULCH_BONUS_CROPS` includes corn and is consumed** (`timing-curves.ts:1066-1075`, `crop-completion.ts:894`). **source-verified**.
- **Catalog/variety/alias resolution** (`loadCropCatalog`, `CROP_IDS`, `seedPopulationForCrop`, `varietiesForCrop`, `SPECIALTY_PROGRAMME_TERMS`) all present and `corn` resolves distinctly from `corn_early`/`ip_corn`. **source-verified**.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks. Seeds 1-3 are referenced only via committed baseline artifacts and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
