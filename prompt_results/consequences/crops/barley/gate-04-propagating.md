# Gate 4 — Propagating (barley)

Verdict: **Pass (source-derived; not re-probed).**

- Rotation: barley is in the `sorghum_small_grain` host group (`src/farmbench/engine/crop-quality.ts:1661`), so Fusarium/small-grain pressure carries between barley, oats and wheat through `refinedRotationQualityFactor`.
- Weed seedbank (`advanceWeedSeedbank`, `src/farmbench/engine/soil.ts`) carries to successors.
- Shared bin: `binMixingSpoilageShare` (`src/farmbench/engine/storage-logistics.ts`) prices a wet lot damaging mates.
- Shared machines/crew: scheduled work consumes capacity.
- Straw/stubble residue: `straw_yielding`/`MULCH_BONUS_CROPS` residue affects soil state (`src/farmbench/engine/tillage-policy.ts#applyFieldOperationCompletion`).
- Adjacency alone spreads nothing (`OFF_FARM_SPREAD_SCOPE`).

Evidence: source-verified.
