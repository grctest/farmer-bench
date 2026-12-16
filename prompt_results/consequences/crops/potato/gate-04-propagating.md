# Gate 4 — Propagating (potato)

Verdict: **Pass (source-derived; not re-probed).**

- Solanaceous rotation: `solanaceousSuccessorPressure` (`src/farmbench/engine/crop-quality.ts`) and `refinedRotationQualityFactor` carry late-blight/PVY/blackleg pressure across the three-year potato rotation interval.
- Shared cellar: `binMixingSpoilageShare` (`src/farmbench/engine/storage-logistics.ts`) prices a rotten lot damaging its neighbours.
- Weed seedbank (`advanceWeedSeedbank`, `src/farmbench/engine/soil.ts`) carries to successors.
- Next-season plow obligation: `PLOW_OBLIGATION_HISTORY_MARKERS.potato` (`src/farmbench/engine/field-history.ts:785`) is resumed by `plowObligationResumeDecision` (`src/farmbench/engine/scheduler/carry-over.ts`), holding a paused follower plant.
- Shared machines/crew: crop-scoped machines are capacity-bound.
- Adjacency alone spreads nothing (`OFF_FARM_SPREAD_SCOPE`).

Evidence: source-verified.
