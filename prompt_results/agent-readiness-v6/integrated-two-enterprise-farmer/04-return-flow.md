# 04 — Return flow

Audit date: 2026-12-28 · Seed: `1` · Ruleset: `realism_v1` · Horizon: 365-day attempt.

Primary return flow: honey harvest/grading → saleable `honey_extracted` lot. Alternate return flow: herd manure → storage/compost → `apply_manure` → field nutrients.

## Honey return trace (source-verified)

1. **Harvest:** `manage_bees action=harvest` routes to `harvestApiaryHoney` (`tools/livestock/registry-apiary-harvest.ts`). It requires phase `evening`, one processing-line use per day, excludes colonies rented for pollination, and checks treatment withdrawal (`honeyWithdrawalUntilTick`) plus residue holds. It consumes the harvestable honey, debits extraction labour cost, and creates a `honey_extracted` inventory lot. The quantity is floored to whole pounds (`quantityLb = floor(harvestableKg × 2.2046)`) before pricing.
2. **Grade:** the lot carries the engine-derived `honeyGrade` from persisted colony moisture/purity/residue/smoke state via `honeyGrade` (`engine/apiary-quality.ts`). Caller-supplied grade/quality fields are ignored/echoed.
3. **Sale:** `sell_product` (`markets`, order 52) → `sellLivestockProduct` (`tools/livestock/registry-livestock-sales.ts`); every honey outlet also calls `honeyTradeBlocked` before moving cash/inventory. `sell_product` rejects caller price arguments with `INVALID_SALE` because the price is catalog/state controlled.
4. **Tracks / audit:** `recordChainAudit` and `withHoneyOversupplyOnLot` persist chain and oversupply state; `apiarySaleBlocked` covers withdrawal/residue holds.

The probe did not reach the honey return step (the harvested honey total was ~0.015 kg by day 64, too small to floor to a positive pound). This is a **source-verified** path, not a runtime claim.

## Manure return trace (alternate cattle + crop loop, source-verified)

- `manage_manure` (order 19.1) `haul`/`sell`/`pile`/`turn`/`apply` routes to `manureStorageToolEntries`; `applyFinishedCompost` calls `applySoilAmendment` and then the same state-derived setback/winter gates used by direct manure application. Compost application checks the windrow is cured, maps the feedstock species to a nutrient profile (never a hardcoded beef label), and records the application.
- `apply_manure` (order 19) → `manureToolEntries` → `calculateManureNutrients`, `manureSetbackCheck`, `manureWinterSpreadAssessment`, `manureIncorporationTiming`, then `applyNutrients` from `soil.ts`. The handler records an application row, draws the mass from the herd pool and from storage once (`storageDrawn: true`), and applies efficacy-adjusted nutrients into `field.soil`. Night `advanceManureStorageNight` advances storage and skips records already drawn, so the same kilograms are not removed twice.
- `applyNutrients` mutates soil N/P/K through the same nutrient ledger used by crop nutrient uptake; no parallel nutrient field was found.

## Evidence matrix — return-flow stage

| Requirement | Finding | Evidence class | Exact source |
|---|---|---|---|
| Honey lot identity | `harvestApiaryHoney` creates a `honey_extracted` inventory lot from persisted colony honey; lot id is deterministic from year/day/phase/postings | source-verified | `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney` |
| Quality / withdrawal gates | Phase `evening` enforced; one harvest per day; withdrawal violations return `LABEL_VIOLATION`; `honeyTradeBlocked` gates every sale outlet | source-verified | `src/farmbench/tools/livestock/registry-apiary-harvest.ts#honeyTradeBlocked`; `src/farmbench/tools/livestock/apiary.ts`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` |
| Honey grading | `honeyGrade` derives grade and price multiplier from moisture, purity, smoke taint and residue; `honeyGradeFromHiveState` reads persisted hive fields | source-verified | `src/farmbench/engine/apiary-quality.ts#honeyGrade`; `#honeyGradeFromHiveState` |
| Cash settlement | `sellLivestockProduct` posts the sale to cash/ledger and consumes inventory; no duplicate credit path was found | source-verified | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` |
| Manure mass / nutrient credit | `apply_manure` uses `calculateManureNutrients` and `applyNutrients`; records carry gross nutrient values with explicit `efficacyFactor`; the single draw is stamped `storageDrawn` | source-verified | `src/farmbench/engine/manure-application.ts#calculateManureNutrients`; `src/farmbench/tools/registry/manure.ts#manureToolEntries`; `src/farmbench/engine/soil.ts#applyNutrients` |
| Manure storage / compost | `advanceManureStorageNight` runs the storage nightly; `applyFinishedCompost` reuses the same nutrient/profile, setback and window authorities | source-verified | `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight`; `#applyFinishedCompost`; `src/farmbench/engine/soil-amendments.ts#applySoilAmendment` |
| No duplicate product or nutrient credit | Probe path did not reach either return flow; source shows one inventory row per bale, one lot per honey harvest, one record draw per manure application | source-verified | `src/farmbench/engine/forage.ts#baleForage`; `#applyForageWorkOrderCompletion`; `src/farmbench/engine/manure-storage.ts` |
| APIary chores / water costs | `colonyWaterHaulCostCents` is read by `manageBeesWater` and `observe-views`; `driftExposureForPlacement` is read by `foundation` and `observe-views` | source-verified | `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents`; `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement` |

## Gate verdict

- Exposed: **yes** (harvest/honey, manure actions present in provider-visible registry).
- Reachable: **source-verified**; not runtime-reached in the short probe.
- Executed/Effective: **source-verified** engine mutation paths; not runtime-probed.
- Settled/durable: **source-verified** (ledger and inventory settle once; storage draw is one-shot).
