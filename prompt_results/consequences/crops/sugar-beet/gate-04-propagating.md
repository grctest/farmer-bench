# Gate 4 — Propagating (sugar_beet)

Verdict: **Pass (source-derived; not re-probed).**

- Rotation: three-year interval (`ROTATION_INTERVAL_YEARS` includes sugar beet at 3, `src/farmbench/engine/crop-quality.ts`) and host-group pressure via `refinedRotationQualityFactor`.
- Clamp neighbours: `binMixingSpoilageShare` (`src/farmbench/engine/storage-logistics.ts`) prices a rotting lot damaging co-stored roots.
- Weed seedbank (`advanceWeedSeedbank`, `src/farmbench/engine/soil.ts`) carries to successors.
- Following field: the mandatory plow obligation persists (`PLOW_OBLIGATION_HISTORY_MARKERS.sugar_beet`, `src/farmbench/engine/field-history.ts:786`) and holds a paused follower plant (`plowObligationResumeDecision`).
- Shared machine/crew: the scoped lifter is capacity-bound.
- Adjacency alone spreads nothing (`OFF_FARM_SPREAD_SCOPE`).

Evidence: source-verified.
