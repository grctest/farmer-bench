# Stage 9: Interaction with the crop enterprise it serves

Verdict: **Functional**. The spray pass changes real crop-protection state, not
just a sprayed-acres counter.

Trace: spray work order completes → `applyFieldOperationCompletion`
(`src/farmbench/engine/crop-operations.ts`) → `applySprayWorkOrderCore`
(`crop-operations.ts:851-1100`) → residue/carryover/resistance stamps and
phytotoxicity → agronomy reads completed sprays through
`sprayControlRecently` (`src/farmbench/engine/crop-zones.ts`) and
`sprayEfficacyForField` (`src/farmbench/engine/agronomy-spray-efficacy.ts`) →
`fieldPestQuality`/yield (`src/farmbench/engine/agronomy.ts`,
`src/farmbench/engine/yield.ts`) → harvest quality/grade.

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Pest/disease pressure changes from a completed spray | `sprayControlRecently` counts only recent, timestamped herbicide/insecticide/fungicide work for the matching guild; `fieldPestQuality` consumes it | The sprayed guild's pressure falls; mechanical weeding only suppresses weeds | source-verified |
| Efficacy is graded, not binary | `sprayEfficacyForField` `agronomy-spray-efficacy.ts`; `sprayerCoverageFactor` `application-constraints.ts:1240-1300`; `sprayCoverageEfficacy` `crop-interventions.ts` | Setup/nozzle/pressure/boom/water-volume/scouting/drift/sub-label all haircut efficacy | source-verified |
| Label, PHI, REI, plant-back, buffer gates use real state | `sprayLegalContextWithBuffer` `src/farmbench/tools/work-order-planning.ts`; `checkStandardSprayBlocks`/`checkZoneSprayBlocks` `registry-work-orders.ts:2030-2080` | Hard cuts → `LABEL_VIOLATION`; derived from field/product stamps | source-verified |
| Pollinator notification changes a decision | `pollinatorNoticeActive` `src/farmbench/engine/sprayer-hygiene.ts:867-885`; bloom-without-notice efficacy cut `crop-operations.ts:1063-1073`; violation `compliance.ts:785-813` (10,000¢) | Notify via `manage_sprayer notify`; otherwise efficacy −10% and a violation | source-verified |
| Overdue over-application reaches chemical cost and crop outcome | `crop-operations.ts:884-925` (extra litres consumed), `machinery-system.ts:1294-1324` (cash waste), `crop-operations.ts:940-990` (phytotoxicity, carryover, resistance) | Both cost and crop effect | source-verified |
| Over-rate beyond label burns the crop | `crop-operations.ts:940-975` | Above 1.5× label rate, damage scales with excess, capped | source-verified |

## Notes

- A spray on a field with no stand still consumes chemical and records residue;
  the crop-quality effect applies only through a stand. That is a real pass, not
  a no-op, but it creates no pest control.
