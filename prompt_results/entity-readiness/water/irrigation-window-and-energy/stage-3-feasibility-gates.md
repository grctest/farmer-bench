# Stage 3 — Feasibility gates (irrigation window)

Verdict: **Fully functional** [source-verified].

- Specific, non-destructive rejection codes for no right, acreage, volume, well capacity, burst, saturated soil and below wilting point; shared order-time gate for all irrigation tools.
- Trace: `water-rights.ts#checkIrrigationFeasibility`, `field-work-irrigation-gates.ts`.
