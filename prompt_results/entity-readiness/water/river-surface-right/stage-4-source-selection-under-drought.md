# Stage 4 — Source selection under drought (river surface right)

Verdict: **Partially functional** [source-verified].

- `selectWaterSource` filters on limit × availability ≥ required and availability > 0, sorting by cost, reliability, id. Under a drought the surface cutoff (0.475 for this source) can zero availability, so the larger 80 ML limit loses to the well.
- **Gap WATER-A (High)**: the free default well (25 ML, 3,000 LPM, 100 condition) can outcompete the surface right while requiring no purchase.
- Trace: `catalog/water.ts:63-79`, `water-rights.ts#ensureFieldWater`.
