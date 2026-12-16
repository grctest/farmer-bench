# Gate 4 — Propagating (canola)

Verdict: **Pass (source-derived; not re-probed).**

- Rotation: canola has rotation interval 2 and host-group pressure flows through `refinedRotationQualityFactor` (`src/farmbench/engine/crop-quality.ts`). The +2% legume-predecessor credit is explicitly **not** granted to canola (documented in `crops.md` and implemented in `refinedRotationQualityFactor`).
- Weed seedbank (`advanceWeedSeedbank`, `src/farmbench/engine/soil.ts`) carries to successors.
- Shared hive: pollination is a capacity path.
- Shared bin/machine: `binMixingSpoilageShare` (`src/farmbench/engine/storage-logistics.ts`); scheduled work consumes capacity.
- Adjacency alone spreads nothing (`OFF_FARM_SPREAD_SCOPE`).

Evidence: source-verified.
