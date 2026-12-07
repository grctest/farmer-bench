# Stage 6 - Rotation memory

Does quality carry forward from prior nitrogen and timing decisions in observable state?

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Protein from nitrogen | `crop-operations.ts:607` (`barleyProteinPctFromNitrogen`) | source-verified |
| Protein inputs persist across split passes | `src/farmbench/engine/state/foundation-seams.ts:255-265` | source-verified |
| Harvest report persists spec | `harvestReport.proteinPct` read at `markets-specialty.ts:1450-1457` | source-verified |
| Storage germination decay | `crop-quality.ts:1519`, `:1584` (malting -> feed below 95%) | source-verified |
| Rotation quality | `refinedRotationQualityFactor` (`crop-quality.ts`, see `lat.md/crops.md#Crop quality and rotation memory`) | source-verified |
| Observable history | **partial** - current protein at `observe-views.ts:844`; no prior-season history or input trace | source-verified |

## Trace

Protein is a function of applied nitrogen and is persisted, so a prior fertilization decision changes the harvest report. Germination decays with moisture/time in storage and can downgrade the lot before sale. Rotation history feeds the quality factor. What is missing is observability of the chain: the agent sees the current number/grade, not the prior inputs or their effect (F40-06).

## Result

Partial. Carry-forward exists in state; explanation and history are not exposed.
