# Stage 4 — Source selection under drought (water right)

Verdict: **Partially functional** [source-verified].

- `selectWaterSource` filters on limit × availability and sorts by cost, reliability, id; the well/reclaimed/surface cuts are deterministic.
- **Gap WATER-C (Medium)**: availability is applied at purchase/selection only; a held right is not cut at feasibility/settlement (prompt WRA-03/RS-01).
- Trace: `catalog/water.ts:63-79`, `water-rights.ts#checkIrrigationFeasibility`.
