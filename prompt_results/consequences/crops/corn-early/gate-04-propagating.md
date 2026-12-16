# Gate 4 — Propagating (corn_early)

Verdict: **Pass/Partial (source-derived; not re-probed).**

- Rotation: `refinedRotationQualityFactor` (`src/farmbench/engine/crop-quality.ts`) applies consecutive-crop and host-group pressure; `continuousCornYieldFactor` (`src/farmbench/engine/yield.ts:345`) reads prior `corn`/`corn_early` years (the loop accepts both ids, `yield.ts:56`) and penalises a continuous corn sequence.
- Weed seedbank (`advanceWeedSeedbank`, `weedStageFromSeedbank`) carries to successors on the field.
- Shared bin: `binMixingSpoilageShare` (`src/farmbench/engine/storage-logistics.ts`) prices co-stored heating.
- Shared machine/crew: scheduled field work consumes capacity, so a breakdown delays other fields.
- Adjacency alone does not spread (off-farm spread out of scope, `OFF_FARM_SPREAD_SCOPE`).

Residual gap: no unharvested marker for `corn_early` (markers are keyed by crop id; only pumpkin/dry bean exist), so the unharvested→successor path is absent.

Evidence: source-verified.
