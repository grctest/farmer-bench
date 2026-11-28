# Stage 2 — Planting into a rain-prone window

Soil-temperature gate, seedbed/establishment factors, and work-order binding. Evidence: **[SRC]**.

- `timing-curves.ts#calibratedPlantingSoilTempGate` and `PLANTING_SLOPES` are consumed by planting settlement; `crustingEmergenceLossFraction:452-464` gates on `CRUSTING_EMERGENCE.rainThresholdMm` and `affectedSoils`, so only rain-prone soil textures take the loss. [SRC]
- Planting work orders bind machines/operators before seed is charged; `registry-work-order-planting.ts#isBoundWorkOrder` gates consumption on `active`/`reserved` status (per `lat.md/agent-readiness.md:121`, now implemented). [SRC]
- Field-level `plant` refuses to overwrite a healthy stand with `FIELD_OCCUPIED` (`:599-604`) and demands `replantRequested` for a failed/recommended stand (`:606+`). [SRC]

Verdict: **works**, including the previously broken replant precondition (resolved F1). No new finding at this stage.
