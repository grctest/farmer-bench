# Stage 3 - Species gate

Cattle mineral fed to sheep must be assessed against the published copper limit, not silently accepted.

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Sheep id normalized | Pass | source-verified | `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId` via `src/farmbench/engine/livestock-nutrition.ts:550` and `src/farmbench/engine/livestock-ration.ts:373` |
| Forbidden SKU is flagged on the ration result | Pass | source-verified | `src/farmbench/engine/livestock-ration.ts#evaluateRation:237-253` returns `FORBIDDEN_COMPONENT`, `forbidden: ['mineral-mix']`, output 0.5 |
| Feed-time hazard | Pass | source-verified | `src/farmbench/engine/livestock-ration.ts#assessFeedHazard:414-424` -> `COPPER_TOXICITY`, health 12, value 0.5 |
| Default feed path refuses | Pass | source-verified | `src/farmbench/tools/livestock/registry-livestock.ts:726-745` returns `PRECONDITION_FAILED`/`FEED_HAZARD_REFUSED` unless `allowHazard: true` |
| Dose-based assessment | Pass | source-verified | `assessCopperPoisoning` computes `doseMgPerHead = quantityKg * copperMgPerKg / head` and severity against `COPPER_TOXIC_MG_PER_HEAD` (`livestock-nutrition.ts:573-578`) |
| Minerals path prices instead of refusing | Pass (by design) | source-verified | `mineralsFollowup` books the dose and calls `applyCopperPoisoning` (`registry-livestock-followups.ts:744-833`) |
| Copper-free SKU is clean | Pass | source-verified | `sheep-mineral.copperMgPerKg = 0`, so `assessCopperPoisoning` returns `clean` (`livestock-nutrition.ts:552-559`) |

## Full trace

- **Public tool:** `manage_livestock action=feed`; `manage_livestock action=minerals`.
- **Handler:** `registry-livestock.ts:520-1148`; `registry-livestock-followups.ts:668-870`.
- **Mutation:** fed lot and hazard stamps (`registry-livestock.ts:940-997`); minerals inventory and herd health (`registry-livestock-followups.ts:717-779`).
- **Night caller:** `applyNightlyCopperDose` (`livestock-tick.ts:1913-1923`); hazard-lot downgrade (`livestock-tick.ts:1406-1468`).
- **Observation:** `missingComponents`, `forbiddenComponents`, `hazard`, `hazardNote`, `copperPoisoning`, `doseMgPerHead`, `withdrawalDays` (`registry-livestock.ts:1060-1118`; `registry-livestock-followups.ts:804-832`).
- **Ledger effect:** vet treatment `veterinary`/`cash` on poisoning (`registry-livestock-followups.ts:758-777`; `registry-livestock.ts:774-793`).
- **Source symbols:** `assessFeedHazard`, `assessCopperPoisoning`, `FEED_COMPOSITION_CATALOG`, `normalizeCalibratedSpeciesId`.
- **Evidence class:** source-verified.

## Analysis

The gate is real on both paths. The feed action refuses by default and names the hazard; the minerals action deliberately commits the dose and prices it, which matches the brief's "rejects or causes a priced consequence". The species decision is engine-owned: neither a caller species label nor a composition claim enters the assessment, and `sheep-mineral` returns a clean assessment by construction.

## Stage findings

None.
