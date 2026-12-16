# Stage 6 — Yield effect and uniformity (water right)

Verdict: **Fully functional** [source-verified].

- Live `soil.ts#waterStress` reaches yield; `yield.ts#waterStressFactor` is advisory with no production caller.
- Pivot uniformity, inspection, VRI and sensor advice are wired where claimed; a clogged pivot reduces delivered depth.
- Trace: `soil.ts#waterStress`, `water-rights.ts#pivotUniformityFactor`, `sensor-irrigation.ts#sensorIrrigationAdvice`.
