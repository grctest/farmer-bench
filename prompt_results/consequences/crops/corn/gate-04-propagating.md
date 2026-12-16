# Gate 4 — Propagating (corn)

Verdict: **Pass/Partial (source-derived; not re-probed).**

- Rotation: `refinedRotationQualityFactor` (`src/farmbench/engine/crop-quality.ts`) reads the last four seasons, charges consecutive-crop penalties down to 0.86 and host-group pathogen pressure; corn is in `ROTATION_PATHOGEN_HOST_GROUPS` (`src/farmbench/engine/crop-quality.ts:1646+`). `continuousCornYieldFactor` (`src/farmbench/engine/yield.ts:345`) applies the 5-15% continuous-corn ceiling penalty, called from the agronomy yield path.
- Weed seedbank: `advanceWeedSeedbank` (`src/farmbench/engine/soil.ts`) and `weedStageFromSeedbank` (`src/farmbench/engine/application-constraints.ts`) couple this field's weeds to later crops on the same field.
- Shared machines/crew: field operations consume machine capacity and operator hours through the scheduler; a broken/overdue machine delays later orders (machinery domain).
- Shared bin/buyer: `binMixingSpoilageShare` (`src/farmbench/engine/storage-logistics.ts`) prices a wet lot heating its mates in the same structure; buyers price each lot from persisted truth.
- Failure reaches neighbouring fields only via shared equipment/water/rotation history, not by adjacency alone (`OFF_FARM_SPREAD_SCOPE` in `src/farmbench/engine/infrastructure-assets.ts`).

Residual gap: corn has no unharvested history marker (see Gate 5), so the unharvested→successor propagation path is absent for corn even though it exists for pumpkin/dry bean.

Evidence: source-verified.
