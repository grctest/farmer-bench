# Stage 3 — Feasibility gates (river surface right)

Verdict: **Fully functional** [source-verified].

- `parcelSupportsIrrigation` requires `irrigation_pivot`/`home_yard`; `checkIrrigationFeasibility` returns the specific codes for no right, acreage, volume, well capacity, burst, saturated soil and below wilting point; one shared order-time gate serves all irrigation tools.
- Trace: `water-rights.ts#checkIrrigationFeasibility`, `field-work-irrigation-gates.ts#assertIrrigationOrderGates`.
