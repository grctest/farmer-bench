# Stage 3 — Deposition

See [README.md](README.md). This stage asks whether a continuous deposition factor decides how much product reaches the target versus moving off-target.

## What works

- `weather.ts#driftDepositionFactor` (`:1219-1249`) is continuous in `windMs`, bearing alignment (cos²), distance decay, and buffer; it returns 0 for upwind targets or targets inside the setback.
- It has two live callers: the on-target efficacy debit at `src/farmbench/engine/crop-operations.ts:598-605` (fed into `sprayCoverageEfficacy` at `:629-635`, then `sprayApplications`/resistance at :636-640), and the neighbour-exposure roll at `src/farmbench/engine/crop-interventions.ts:272-288`. A third live caller exists in `bees.ts:860` for apiary drift.
- [[lat.md/weather#Field weather]] describes these as live drift effects; the seed-1 probe confirms wind/direction variability gives the curve dynamic range.

## What is broken / missing for an agent

1. **Synthetic on-target proxy.** `crop-operations.ts:591-605` places the deposition target at `distM = max(100, labelBufferM * 2)` exactly downwind of the source, so alignment ≈ 1 by construction and no real neighbour enters the on-target efficacy path. Effective retained deposit is thus nearly constant at a given wind speed. [[lat.md/weather#Field weather]]
2. **Cardinal-only neighbour bearings** in the complaint path (`crop-interventions.ts:267`, `BEARING_DEG` map) mean a neighbour at 295° is treated as 270° — a coarse disaggregation of the continuous bearing the persona insists on.
3. Two callers derive geometry from different sources (synthetic downwind vs real neighbour), so they do not share one deposition model.

## How to fix

- Build one per-spray neighbour target list (with degree bearings) and pass it to both the efficacy and complaint callers; drop the synthetic `2× buffer` target.
- Replace `BEARING_DEG` with degree-valued neighbour coordinates; add a test that a neighbour at 295° produces a different exposure factor than one at 270°.
- Publish the computed `driftDepositionFactor` in the `spray_field` result so the agent can learn from it.
