# Stage 6 — Yield effect and uniformity (frost chain)

Verdict: **Fully functional** [source-verified].

- Live `soil.ts#waterStress` reaches yield; `yield.ts#waterStressFactor` is advisory with no production caller.
- Pivot uniformity, inspection, VRI and sensor advice are wired; clogged pivots cost yield.
- Trace: `soil.ts#waterStress`, `water-rights.ts#pivotUniformityFactor`.
