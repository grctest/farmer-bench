# Gate 07 — Recoverable at real cost

Drain, repair, replant, protect, dry, cull, and restore actions are reachable, bounded, and charged once with residual damage.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Drainage repair | tile blowout repaired at real cost | src/farmbench/engine/tile-drainage.ts#applyTileBlowout |
| Pipe repair | burst pipe repaired once | src/farmbench/engine/water-rights.ts#burstPipeOutcome |
| Replant path | replant within planting fitness | src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion |
| Planting fitness | late-start coverage governs replant | src/farmbench/engine/timing-curves.ts#finalPlantingCoverage |
| Drying path | wet lots dried at energy cost | src/farmbench/engine/drying.ts#estimateDrying |
| Protection | bedding and shelter cost real cash | src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction |
| Cull path | stressed head removed with write-down | src/farmbench/engine/livestock-value.ts#removeHeadAndValue |
| Block renewal | damaged blocks removed or kept | src/farmbench/engine/perennial-blocks.ts#removeBlock |
| Residual damage | recovery leaves priced residue | src/farmbench/engine/crop-quality.ts#harvestGradeForCrop |
| Once-only | repair and claim keys block doubles | src/farmbench/engine/insurance-engine.ts#preventedPlantingPaidKey |

Verdict: Pass

Evidence class: source-verified
