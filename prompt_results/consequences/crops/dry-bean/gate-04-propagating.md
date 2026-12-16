# Gate 4 — Propagating (dry_bean)

Verdict: **Pass (source-derived; not re-probed).**

- Sclerotinia is shared with `sunflower` in `ROTATION_PATHOGEN_HOST_GROUPS` (`src/farmbench/engine/crop-quality.ts:1646-1663`), so a preceding sunflower raises dry-bean pressure through `refinedRotationQualityFactor` and `sclerotiniaDiseasePressure` (`src/farmbench/engine/pests.ts:655`).
- Unharvested dry bean **is** a named carry-over marker (`UNHARVESTED_HISTORY_MARKERS.dry_bean = 'unharvested_dry_bean'`, `src/farmbench/engine/field-history.ts:692`) and flows into the successor's fitness via `unharvestedCarryoverFitnessFactor` (745).
- Shared bin: `binMixingSpoilageShare` (`src/farmbench/engine/storage-logistics.ts`) prices a wet lot damaging its mates.
- Weed seedbank (`advanceWeedSeedbank`, `src/farmbench/engine/soil.ts`) carries to the successor.
- Adjacency alone spreads nothing (`OFF_FARM_SPREAD_SCOPE`).

Evidence: source-verified.
