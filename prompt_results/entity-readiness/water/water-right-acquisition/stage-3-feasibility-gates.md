# Stage 3 — Feasibility gates (water right)

Verdict: **Fully functional** [source-verified].

- `parcelSupportsIrrigation` and `checkIrrigationFeasibility` return the specific codes (`NO_WATER_RIGHT`, `WATER_RIGHT_ACREAGE_EXCEEDED`, `WATER_RIGHT_EXCEEDED`, `WELL_CAPACITY_EXCEEDED`, `PIPE_BURST_ACTIVE`, `SOIL_SATURATED`, `BELOW_WILTING_POINT`, expiry) without mutating state.
- `assertIrrigationOrderGates` is shared by all irrigation booking tools.
- Trace: `water-rights.ts:646`, `field-work-irrigation-gates.ts`.
