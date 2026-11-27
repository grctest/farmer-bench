# Stage 3: Seedbed and downforce

## Verdict

**Partially functional.** Depth/population/downforce/saturation feed one establishment factor; there is no separate seedbed-preparation tool and plate/meter mismatches are warnings beyond the factor.

## Public surface and trace

- **Public tool / action:** plant_field args planterDepthIn/planterDepth, downForcePsi/down_force_psi/downForce, seedPlateId, meterSetting, tenderCleanoutVerified, implementWeightKg, tyrePressureKpa
- **Exact schema / aliases:** Alias sets via stringArgAny/numberArg; no dedicated seedbed tool name.
- **Registration & availability predicate:** fieldWorkToolEntries.
- **Handler:** planting work order effect fields -> plantingSeedbedFactor.
- **Engine mutation:** plantingSeedbedFactor (crop-interventions.ts:50) multiplies depth, population, downforce and saturation; downForceEstablishmentFactor (:112).
- **Scheduler / Night caller:** Completion at scheduler tick.
- **Persisted state & invariants:** Stand establishment fields.
- **Observation / alert:** Result warnings for plate/meter mismatch.
- **Ledger / NAV settlement:** No separate seedbed cost.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | Arguments on plant_field only (source-verified). |
| Reachable | Schema admits aliases (source-verified). |
| Executed | Handler live (source-verified). |
| Effective | Factor affects establishment (source-verified). |
| Observable | Warnings only for plate/meter (source-verified). |
| Settled | No separate cash (source-verified). |
| Repeatable | No probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| plantingSeedbedFactor called at crop-completion.ts:925 | source-verified | crop-interventions.ts:50, :80 |
| downForceEstablishmentFactor owner and re-export | source-verified | crop-interventions.ts:112; crop-completion.ts:441 |
| No public seedbed-preparation tool | source-verified | src-wide tool name search |

## Notes

No additional stage-specific notes.
