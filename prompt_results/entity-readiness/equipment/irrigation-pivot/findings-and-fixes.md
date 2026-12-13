# Findings and fixes - `irrigation_pivot`

No source, tests, catalogs, configuration or `lat.md/` were modified.

## PIV-F01 - Medium - Winterisation is field-level and not bound to the pivot

- **Where**: `src/farmbench/tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder` (requires an irrigation system on the field, then completes the order, stamps `winterisedYearIndex/Day` and posts `WINTERISATION_COST_CENTS` = 6,000 when no `machineId`/`operatorId` is supplied); `src/farmbench/engine/machinery-system.ts#publishCalibrationReadinessAdvisories` ("advisory only, no gate applied").
- **What**: the pivot's catalog `winterise_irrigation` capability is never required, and the machinery-side winterisation readiness is advisory. The field-level burst consequence (`water-rights.ts#burstPipeOutcome`) is enforced; the pivot asset's own winterisation is not.
- **Why it matters**: the prompt says "this asset is defined by its winterisation deadline"; an agent can winterise with a fee and no owned pivot, and a pivot can sit un-winterised with no machine-level gate.
- **Fix**: require a delivered, field-installed pivot bound to the field for `winterise_irrigation` (or make the machinery gate settle a real consequence on the pivot, e.g. burst damage to the pivot asset), and gate the readiness advisory on `machineWinterisationGateEnabled` with a settlement path.
- **Regression**: positive - winterising a field with no delivered pivot is refused (`PRECONDITION_FAILED`, enabling `buy_machine`), and a pivot past the deadline in a freeze takes persisted damage; negative - a properly installed pivot winterises once for 6,000 c and the burst check stands down.

## PIV-F02 - Low - `inspect_pivot` needs no owned pivot

- **Where**: `src/farmbench/tools/registry/field-work.ts` (`inspect_pivot` reads/writes `field.pivotUniformityPct` and accepts `service`).
- **What**: pivot uniformity can be metered and serviced on a field with no pivot asset; the pivot state lives on the field, not the machine.
- **Fix**: require a delivered pivot installed on the field before inspecting/servicing, or explicitly document field-level pivot state as intentional.
- **Regression**: positive - inspection without a pivot is refused; negative - with a pivot it records/servicing clears clogs as today.

## PIV-F03 - Low - Cold-season wear multiplier is 4, not 2

- **Where**: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`.
- **Fix**: align the prompt/lat wording or the constant.
- **Regression**: positive - freezing wear is 8x warm; negative - warm stays 0.5.

## PIV-F04 - Low - No hard six-exposure annual cap

- **Where**: `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure`.
- **Fix**: gate on `coldExposureCount < 6` per year or document attenuation as intended.
- **Regression**: positive - seventh exposure charges zero; negative - first charges full.

## PIV-F05 - Low - `applyMachineLayUp` request branch unreachable

- **Where**: `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` (`automatic = true`).
- **Fix**: make `automatic` a real predicate or delete the dead branch/notice.
- **Regression**: positive - with automatic lay-up off, requested units lay up and others notice; negative - default unchanged.
