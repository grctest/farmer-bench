# Findings and fixes — seed and varieties

## SV-01 — Prompt/doc counts are stale (17 SKUs, 13 varieties)

- **Severity:** Low
- **Evidence class:** source-verified (vs historical prompt premise)
- **Location:** `catalog/data/products/seed.json`; `catalog/data/varieties/varieties.json:5-125`
- **Why it matters:** The brief says 15 seed SKUs and nine variety ids; source has 17 and 13. A stale premise can hide coverage gaps or waste audit effort.
- **Exact fix:** regenerate the counts from the catalog in the prompt/notes, not by hand.
- **Positive regression:** a catalog test asserts the documented count equals the loaded catalog length.
- **Negative regression:** adding a SKU without updating the doc fails that test.
- Re-verified: `catalog/data/products/seed.json` has 17 `seed-*` ids and `catalog/data/varieties/varieties.json:5-125` has 13 ids (source-verified).

## SV-02 — Seed population persists only as a 0..1 factor, not seeds/acre

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `catalog/seed-populations.ts:229-265`; `engine/crop-completion.ts:1029-1043`; `engine/state/invariants.ts:985-987`
- **Why it matters:** `seedPopulationForCrop` returns planted and final-stand seeds/acre, but the stand keeps only `populationFactor`. Later status/settlement cannot reconcile the planted rate to the catalog rate, and the only raw target published is canola's (`crop-completion.ts:1031-1034`).
- **Exact fix:** persist `plantedSeedsPerAcre` and `finalStandSeedsPerAcre` (or the resolved band) on `CropStand`, validate them in invariants, and expose them in field status.
- **Positive regression:** after planting corn at the catalog rate, `get_field_status` reports the same seeds/acre as `seedPopulationForCrop`.
- **Negative regression:** a stand with no stored population still loads and reports `null` rather than a fabricated number.
- Re-verified: `CropStand` (`engine/phenology.ts:147-237`) carries only `populationFactor`, `emergedPlantsPerAcre` and `targetPlantsPerAcre`; `state/invariants.ts:985-987` validates `populationFactor`; the canola target is the only raw seeds/acre published (`engine/crop-completion.ts:1029-1034`) (source-verified).

## SV-03 — Variety coverage gaps across crops

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `engine/varieties.ts:30-186`; `catalog/data/varieties/varieties.json`
- **Why it matters:** Engine varieties exist for corn, corn_early, soybean, oats, winter_wheat, sorghum, sunflower and canola only; catalog varieties add potato, alfalfa and flower crops. Barley, pumpkin, dry_bean, sugar_beet and cover_mix have no variety choice, so "variety selection" is not a general capability.
- **Exact fix:** add at least one engine row per `CROP_IDS` entry, or have the ranking tool explicitly report `no varieties published for <crop>` instead of an empty list.
- **Positive regression:** ranking barley returns at least one choice.
- **Negative regression:** ranking an unknown crop returns `[]` with an explicit reason.
- Re-verified: `engine/varieties.ts:30-186` registers varieties for 8 crops only (corn, corn_early, soybean, oats, winter_wheat, sorghum, sunflower, canola); `CROP_IDS` has 17 entries (`catalog/schemas.ts:43-61`), leaving pumpkin, dry_bean, barley, sugar_beet and cover_mix without a variety (source-verified).

## SV-04 (Low, CORRECTED) — `realism/seed_skus.json` stub located (it is a placeholder)

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/catalog/data/realism/seed_skus.json:1-12`
- **Correction:** the original audit searched a root `realism/` directory and concluded the stub was missing. The file exists under `catalog/data/realism/` and is a 12-line placeholder: one provisional rule (`seed_skus_rule_1`, `value: true`) with `provenance: estimate/low`. It carries no per-SKU coverage, so the substance of the finding stands, but the "cannot be located" premise is wrong.
- **Why it matters:** The prompt treats the stub as an audit target; the stub has no SKU table, so the realism-coverage claim is unsupported rather than absent.
- **Exact fix:** locate the current realism seed table (or confirm removal) and update the prompt/doc reference; if absent, add the table under the current realism layout.
- **Improved fix:** the table is present but empty of content - replace the single provisional rule in `catalog/data/realism/seed_skus.json` with one row per `seed-*` SKU (id, rate basis, germination/vigour reference) and load it where seed SKUs are resolved; do not add a second table under a different `realism/` root.
- **Positive regression:** a test asserts the referenced realism seed file exists and covers every `seed-*` SKU.
- **Negative regression:** a missing file yields a clear "not found" rather than a silent pass.

## SV-05 (Medium, CORRECTED) — Same variety id exists in both engine and catalog tables

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `engine/varieties.ts:164-185` (`canola-early-1000gdd`, `canola-full-1100gdd`) vs `catalog/data/varieties/varieties.json:75-94` (same ids)
- **Correction (incomplete scope):** a third duplicate id is `corn_early_95rm` - engine `engine/varieties.ts:42-52` vs catalog `catalog/data/varieties/varieties.json:5-13`. The canola pair remains the clearest case because both rows are ranked under `canola`.
- **Why it matters:** `rankVarietiesCanonical` concatenates engine and catalog results (`engine/varieties.ts:322-326`), so the same variety id appears twice with different `expectedYieldFactor`/`reason` values. An agent picking by id cannot tell which row is authoritative.
- **Exact fix:** deduplicate by id in `rankVarietiesCanonical` (prefer catalog when present) or namespace engine ids (`engine:`) so identity is unique.
- **Positive regression:** ranking canola returns each id exactly once.
- **Negative regression:** a crop with only engine rows still returns all of them.

## New findings (enhancement pass)

## NEW-01 (Low) - `varietyTraitRatings` has no caller

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `catalog/varieties.ts:173-185` `varietyTraitRatings`
- **Why it matters:** its doc comment says it is the "Published trait summary used by the crop guide and strip-trial planner", but a grep over `src/farmbench` finds only the definition - no registry tool, engine caller or public export consumes it. The published maturity/yield/disease/premium tuple is therefore not part of any loop, so an agent cannot read the trait summary the helper promises.
- **Exact fix:** call it from the variety-ranking read tool (`tools/registry/observe.ts:1633`) or the strip-trial planner (`tools/registry/info-economy.ts:848`) and return the ratings in the result data, or delete the helper and its claim.
- **Positive regression:** the ranking/strip-trial response includes `relativeMaturityDays`, `yieldIndex`, `diseaseResistance` and `seedCostPremiumPct` equal to the catalog fields.
- **Negative regression:** a variety missing from the catalog is rejected by id, not silently returned with fabricated ratings.

## Enhancement pass summary

- SV-01: Confirmed (17 SKUs / 13 varieties re-counted).
- SV-02: Confirmed (`CropStand` still stores only `populationFactor`).
- SV-03: Confirmed (5 crops still have no variety row).
- SV-04: Corrected (stub exists at `catalog/data/realism/seed_skus.json`; wrong location, still a placeholder).
- SV-05: Corrected (incomplete scope; `corn_early_95rm` is a third duplicate id).
- NEW-01: New (Low; unused `varietyTraitRatings`).
- Counts: 3 confirmed / 2 corrected / 0 invalidated / 1 new. Runtime not re-probed.
