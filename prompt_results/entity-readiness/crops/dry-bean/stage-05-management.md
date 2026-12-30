# Stage 5 — Management practices: best and worst

## Scope

Verify seedbed preparation, seeding population, depth/downforce, residue/tillage
compatibility, scouting, and label-compliant fungicide actually change persisted state and
that blocked work stays recoverable.

## Evidence matrix

| Claim | Evidence | Source anchor |
|---|---|---|
| Seedbed factor and same-year bonus | source-verified | `src/farmbench/engine/crop-interventions.ts#plantingSeedbedFactor`, `#SEEDEBED_ESTABLISHMENT_BONUS_PCT` |
| Downforce establishment factor | source-verified | `crop-interventions.ts#downForceEstablishmentFactor` |
| 105,000 seeds/ac and 0.875 stand load into yield | source-verified | `catalog/seed-populations.ts#seedPopulationForCrop`; `crop-completion.ts#applyPlantCompletion` |
| Spray coverage efficacy / drift / REI | source-verified | `crop-interventions.ts#sprayCoverageEfficacy`, `#applySprayDriftComplaints`, `#reiEntryOutcome` |
| Scouting required before spray on pest crops | source-verified | `tools/registry/field-work-resistance.ts#sprayThresholdBlock`; `application-constraints.ts#scoutingVisibleResistance` |
| No-till + till refusal | source-verified | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` |
| Header mismatch / pod shatter | source-verified | `src/farmbench/engine/harvest.ts#headerMismatchOutcome`, `#HEADER_MISMATCH_LOSS_PCT`; `crop-quality.ts#dryBeanPodShatterLb` |
| Work order binding / requeue | source-verified | `tools/registry-work-orders.ts#maybeActivateCropWorkOrder`; `registry-work-order-activation.ts#activateOperationWorkOrder` |
| Rotation-pathogen memory is durable | source-verified | `crop-quality.ts#rotationPathogenPressure`; consumed at harvest and field status |

## Trace

- **Exposed / Reachable** — `plant_field`, `spray_field`, `till_field`,
  `scout_field`, `activate_work_order`, `cancel_work_order`; capacity and cash gates via
  `availableToolsForState`.
- **Executed** — work-order handlers settle seedbed, downforce, spray efficacy, drift and
  REI; a blocked work order returns a proposal with an `activate_work_order` hint.
- **Effective** — worst practice (wet/frozen seedbed, untrafficable field, mismatched
  header, uncalibrated sprayer) reduces stand or pays loss/dockage; a blocked field
  remains recoverable because the stand/ledger are untouched.
- **Observable** — rejection payloads carry `enablingTool`; alerts name `spray_field`,
  `activate_work_order`, etc.
- **Settled and durable** — order completion is id-keyed; replays do not double-charge.

## Verdict

**Fully functional** (source-verified). No runtime probe.
