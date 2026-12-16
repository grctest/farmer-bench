# Stage 6 — Yield effect and uniformity (irrigation window)

Verdict: **Fully functional** [source-verified].

- Live `soil.ts#waterStress` reaches yield; the advisory `yield.ts#waterStressFactor` has no production caller (prompt IEW-03 doc drift confirmed: budget view and frost guard are live readers; only the yield helper is advisory).
- Pivot uniformity, inspection, VRI and sensor advice are wired; a clogged pivot costs yield.
- Trace: `soil.ts#waterStress`, `water-rights.ts#pivotUniformityFactor`.
