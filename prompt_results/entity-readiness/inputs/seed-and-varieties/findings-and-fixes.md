# Findings and fixes — seed and varieties

## SV-01 — Prompt/doc counts are stale (17 SKUs, 13 varieties)

- **Severity:** Low
- **Evidence class:** source-verified (vs historical prompt premise)
- **Location:** `catalog/data/products/seed.json`; `catalog/data/varieties/varieties.json:5-125`
- **Why it matters:** The brief says 15 seed SKUs and nine variety ids; source has 17 and 13. A stale premise can hide coverage gaps or waste audit effort.
- **Exact fix:** regenerate the counts from the catalog in the prompt/notes, not by hand.
- **Positive regression:** a catalog test asserts the documented count equals the loaded catalog length.
- **Negative regression:** adding a SKU without updating the doc fails that test.

## SV-02 — Seed population persists only as a 0..1 factor, not seeds/acre

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `catalog/seed-populations.ts:229-265`; `engine/crop-completion.ts:1029-1043`; `engine/state/invariants.ts:985-987`
- **Why it matters:** `seedPopulationForCrop` returns planted and final-stand seeds/acre, but the stand keeps only `populationFactor`. Later status/settlement cannot reconcile the planted rate to the catalog rate, and the only raw target published is canola's (`crop-completion.ts:1031-1034`).
- **Exact fix:** persist `plantedSeedsPerAcre` and `finalStandSeedsPerAcre` (or the resolved band) on `CropStand`, validate them in invariants, and expose them in field status.
- **Positive regression:** after planting corn at the catalog rate, `get_field_status` reports the same seeds/acre as `seedPopulationForCrop`.
- **Negative regression:** a stand with no stored population still loads and reports `null` rather than a fabricated number.

## SV-03 — Variety coverage gaps across crops

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `engine/varieties.ts:30-186`; `catalog/data/varieties/varieties.json`
- **Why it matters:** Engine varieties exist for corn, corn_early, soybean, oats, winter_wheat, sorghum, sunflower and canola only; catalog varieties add potato, alfalfa and flower crops. Barley, pumpkin, dry_bean, sugar_beet and cover_mix have no variety choice, so "variety selection" is not a general capability.
- **Exact fix:** add at least one engine row per `CROP_IDS` entry, or have the ranking tool explicitly report `no varieties published for <crop>` instead of an empty list.
- **Positive regression:** ranking barley returns at least one choice.
- **Negative regression:** ranking an unknown crop returns `[]` with an explicit reason.

## SV-04 — `realism/seed_skus.json` stub cannot be located

- **Severity:** Low
- **Evidence class:** source-verified (absence)
- **Location:** `realism/` (only `baseline/` and `bench/` directories visible); no `seed_skus.json`
- **Why it matters:** The prompt treats the stub as an audit target; if it moved or was removed, the realism-coverage claim is stale.
- **Exact fix:** locate the current realism seed table (or confirm removal) and update the prompt/doc reference; if absent, add the table under the current realism layout.
- **Positive regression:** a test asserts the referenced realism seed file exists and covers every `seed-*` SKU.
- **Negative regression:** a missing file yields a clear "not found" rather than a silent pass.

## SV-05 — Same variety id exists in both engine and catalog tables

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `engine/varieties.ts:164-185` (`canola-early-1000gdd`, `canola-full-1100gdd`) vs `catalog/data/varieties/varieties.json:75-94` (same ids)
- **Why it matters:** `rankVarietiesCanonical` concatenates engine and catalog results (`engine/varieties.ts:322-326`), so the same variety id appears twice with different `expectedYieldFactor`/`reason` values. An agent picking by id cannot tell which row is authoritative.
- **Exact fix:** deduplicate by id in `rankVarietiesCanonical` (prefer catalog when present) or namespace engine ids (`engine:`) so identity is unique.
- **Positive regression:** ranking canola returns each id exactly once.
- **Negative regression:** a crop with only engine rows still returns all of them.
