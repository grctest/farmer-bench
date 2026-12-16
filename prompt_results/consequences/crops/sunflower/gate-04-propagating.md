# Gate 4 — Propagating (sunflower)

Verdict: **Pass (source-derived; not re-probed).**

- Sclerotinia is shared with `dry_bean` in `ROTATION_PATHOGEN_HOST_GROUPS` (`src/farmbench/engine/crop-quality.ts:1646-1663`), so a preceding dry bean raises sunflower pressure and vice versa through `refinedRotationQualityFactor` and `sclerotiniaDiseasePressure` (`src/farmbench/engine/pests.ts:655`).
- Weed seedbank (`advanceWeedSeedbank`, `src/farmbench/engine/soil.ts`) carries to successors.
- Shared hive: pollination is a capacity path; an unpaid/failed hive lowers the boost for the field.
- Shared header/bin: wrong header priced via `headerMismatchOutcome` (`src/farmbench/engine/harvest.ts`); `binMixingSpoilageShare` (`src/farmbench/engine/storage-logistics.ts`) spreads heating.
- Adjacency alone spreads nothing (`OFF_FARM_SPREAD_SCOPE`).

Evidence: source-verified.
