# Stage 2 — Feasibility gates (pivot seam)

Verdict: **Partially functional** [source-verified].

- `checkIrrigationFeasibility` rejects no-right, burst, saturated soil and below-wilting with specific codes before any soil or ledger write, using the state-derived clock.
- **SEAM-01 (Medium)**: the check calls `ensureFieldWater`, which normalizes water state and can lazily create a default right/well; if the order gate persists the returned water, a mere feasibility check commits state. This is a side effect in a gate.
- Trace: `water-rights.ts:646-785`, `field-work-irrigation-gates.ts#assertIrrigationOrderGates`.
