# Same-mode resistance

Checks that repeated same-mode spraying degrades efficacy via the published resistance trajectory and trip constant.

## Documented intent
- `lat.md/precision-agronomy.md#Pest pressure`, `lat.md/crop-operations.md#Interventions`: same-mode streak reduces spray efficacy.

## Current source
- `RESISTANCE_SAME_MODE_TRIP = 2`; `resistanceFactorAfterSpray` adds 0.1 per streak beyond the trip. `[source-verified]` (`engine/application-constraints.ts:1516,1527–1544`).
- `projectResistanceTrajectory` is called at `engine/agronomy.ts:333`; `resistanceFactorAfterSpray` at `:393`, feeding the spray efficacy pass. `[source-verified]`.

## Finding
None. The earlier "helpers dead on `standard`" claim is **fixed**. `[source-verified]`.

## Verdict
**Pass.**
