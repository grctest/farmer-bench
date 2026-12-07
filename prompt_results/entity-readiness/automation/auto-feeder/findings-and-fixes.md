# Findings and fixes - auto feeder

No runtime probe was run. No material finding was established at source.

## Note AU-N1 - "test-only callers" suspicion is refuted (not a finding)

The prompt asks to confirm or refute that `automationServiceObservation`, `automationAssetConditionAlerts` and `lowGeneratorReserveAlert` have test-only callers. Current source calls all three from live paths:

- `src/farmbench/tools/registry/operations.ts` (automation status tool: `service`, `conditionAlerts`, `lowReserveAlert`).
- `src/farmbench/engine/observe-views.ts` (observation views, lines ~3391 and ~3431).

No fix is required; record as resolved.

## Note AU-N2 - Worn asset drops out of power load (not a finding)

`automationLoadKw` filters `conditionPct > 0`, so a worn-out asset stops counting against backup generation at the same time its rule stops executing. This is consistent, but the status readout should ideally distinguish "installed but worn" from "absent" so an agent does not mistake zero load for no asset. Proposed (Low, optional):

- Fix: report worn assets with `conditionPct: 0` and `powerKw: 0` in the same status row.
- Positive regression: after wear-out the rule is advisory and the load drops.
- Negative regression: a serviced asset still contributes 3 kW.
