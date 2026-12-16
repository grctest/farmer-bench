# herbicide carryover - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity and state
All gates pass. Persisted field residue bounded by
`src/farmbench/engine/state/invariants.ts#assertFieldChemicalState`; exposed through
field status.

## Stage 2 - Dynamics and live callers
All gates pass. `src/farmbench/engine/soil.ts#decayHerbicideCarryover` has a Night
caller in `agronomy.ts` and mutates persisted soil state.

## Stage 3 - Advisory separation
All gates pass.

| Path | Consumes carryover? | Class |
|---|---|---|
| Planting-time plant-back gate | yes (`PLANT_BACK_RESIDUE`) | source-verified |
| Re-entry / rotation advisory | no | source-verified gap |

Finding HC-01 (Medium): no re-entry or rotation advisory prices the residue; the
planting gate is the only decision input.

## Stage 4 - Control decision and economics
All gates pass. `weedToolDecision`/`WEED_TOOL_ECONOMICS`; herbicide pass charges
2,800c/ac through a work order.

## Stage 5 - Cross-season persistence
All gates pass. Residue survives the year boundary and decays by organic matter.

## Stage 6 - Observation and alerts
All gates pass. Field status discloses carryover and the plant-back requirement.

## Stage 7 - Failure modes and recovery
All gates pass. Early planting after a residual herbicide is refused with
`requiredDays`; the wait clears with decay.

## Stage 8 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed carryover year executed.
