# Stage 6: Spray interplay — beneficial-insects-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

Sprays expiring releases as advertised and avoided REI/drift/resistance/coverage/fuel costs being real rather than narrative.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Spray expiry | `applySprayWorkOrder` filters `field.beneficials` with `isActiveBeneficialRelease` and writes only the surviving list | source-verified |
| No phantom mutation | When no release is removed, the field record is left unchanged | source-verified |
| Constraint gates | `checkApplicationLabel`, `reiEntryOutcome` remain the spray-side gates | source-verified |
| Cost reality | Spray costs are posted by the spray work-order path; avoided costs are counterfactual, not automatically credited to a release | source-verified |
| Suppression after spray | `fieldPestSuppression` reads the pruned records on the next Night tick | source-verified |
| Observation | Active-release view drops sprayed-off records from the field projection | source-verified |
| Ledger / NAV | No release credit is posted for avoided sprays; any "savings" are analytic only | source-verified |

## Positive path

A spray clears active releases and the next quality tick no longer claims biological suppression; the agent sees the updated empty list.

## Negative / guard path

A field with no releases is unchanged by the pruning branch. The "avoided REI/drift/fuel cost" promise is a counterfactual framing, not a settled cash benefit — reported as an economic caveat, not a wiring defect.

## Exact source citations

- src/farmbench/engine/crop-operations.ts#applySprayWorkOrder
- src/farmbench/engine/crop-interventions.ts#reiEntryOutcome
- src/farmbench/engine/application-constraints.ts#checkApplicationLabel
- src/farmbench/engine/beneficials.ts#isActiveBeneficialRelease

## Evidence labels

**source-verified** for all rows. No **runtime-probed** claim.

## Stage-specific findings

None open at this stage.
