# Stage 3 - Seedbed and downforce

Verdict: **Partially functional** - plate/meter/cleanout problems are warnings only. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `plant_field` accepts `planterDepthIn`, `downForcePsi`, `seedPlateId`, `meterSetting`, `tenderCleanoutVerified`; `configure_machine` accepts `implementWeightKg`, `tyrePressureKpa`. |
| Reachable | pass | Bound planter/operator required. |
| Executed | pass | `src/farmbench/engine/crop-interventions.ts#plantingSeedbedFactor` consumes depth, population, downforce and saturation; `#downForceEstablishmentFactor` prices the 40-150 psi band, heavy-on-wet and light-on-hard cases, floored at 0.85. |
| Effective | **partial** | A plate or meter that does not match the crop plate base, or an unverified tender cleanout, only appends a warning string (`registry-work-order-planting.ts:363-376`); the order still books and the stand still establishes. There is no separate public seedbed-preparation tool. |
| Observable / recoverable | pass | Warnings are returned in the order result. |
| Settled / durable | pass | Settings persist on the order.
| Repeatable / economical | pass | Per-order settings.

## Trace

- Tools: `plant_field`, `configure_machine`.
- Engine: `plantingSeedbedFactor`, `downForceEstablishmentFactor`.
- Handler: `createPlantingWorkOrder`.
- Persisted state: work-order effect data.
- Observation/alert: warnings.
- Ledger/NAV: establishment factor into yield.
- Exact symbols as above.

## Notes

SP-02/F-SP-03 in findings-and-fixes.md.
