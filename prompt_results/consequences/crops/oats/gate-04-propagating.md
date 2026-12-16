# Gate 4 — Propagating (oats)

Verdict: **Pass (source-derived; not re-probed).**

- Rotation: oats is in the `sorghum_small_grain` host group (`src/farmbench/engine/crop-quality.ts:1662`), so small-grain pathogen pressure carries between oats, barley and wheat via `refinedRotationQualityFactor`.
- Weed seedbank: `advanceWeedSeedbank` (`src/farmbench/engine/soil.ts`) → `weedStageFromSeedbank` (`src/farmbench/engine/application-constraints.ts`).
- Nurse crop: companion competition applies through `intercropFactor` (`src/farmbench/engine/intercropping.ts:494`) for the first 60 days; the companion's N credit is banked on termination (`terminateIntercrop:427`).
- Shared bin: `binMixingSpoilageShare` (`src/farmbench/engine/storage-logistics.ts`).
- Shared machines/crew: scheduled work consumes capacity.
- Adjacency alone spreads nothing (`OFF_FARM_SPREAD_SCOPE`).

Evidence: source-verified.
