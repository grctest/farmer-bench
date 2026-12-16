# Stage 6 — Yield effect and uniformity (tile drainage)

Verdict: **Fully functional** [source-verified].

- Drained fields stay better aerated, feeding the live `soil.ts#waterStress` yield path; `yield.ts#waterStressFactor` remains advisory with no production caller.
- Pivot uniformity and VRI factors are separate and wired where claimed.
- Trace: `soil.ts#waterStress`, `water-rights.ts#pivotUniformityFactor`.
