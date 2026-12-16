# Stage 3 — Feasibility gates (domestic well)

Verdict: **Fully functional** [source-verified].

- `parcelSupportsIrrigation` requires `irrigation_pivot` or `home_yard`; `checkIrrigationFeasibility` returns the specific codes `NO_WATER_RIGHT`, `WATER_RIGHT_ACREAGE_EXCEEDED`, `WATER_RIGHT_EXCEEDED`, `WELL_CAPACITY_EXCEEDED`, `PIPE_BURST_ACTIVE`, `SOIL_SATURATED`, `BELOW_WILTING_POINT` (and the expiry code) without mutating state.
- `assertIrrigationOrderGates` is the single shared order-time gate for `irrigate_field`, `schedule_irrigation` and `schedule_fertigation`.
- Trace: `water-rights.ts#checkIrrigationFeasibility` (646), `tools/registry/field-work-irrigation-gates.ts`.
