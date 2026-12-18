# Stage 2 - Water balance

Re-audit against the current tree. Evidence **source-verified**; no runtime
probe or season run was executed.

## What works (source-verified)

- `src/farmbench/engine/soil.ts#updateSoilWithFlux` (~521-665) is a real water
  balance: infiltration capped by texture/OM and elapsed hours, runoff,
  gravity drainage, tile drainage, ET bounded by plant-available water
  (`Math.min(waterAfterDrain - wiltingPoint, et0Mm)`, ~564-565), and a clamp
  between wilting point and field capacity (~566-569). It validates inputs and
  asserts the nutrient balance after the update.
- The agronomy pass calls it with quarter-day precipitation, quarter-day et0
  (x1.5 under a drought event), `hours: 6` and the field air temperature
  (`src/farmbench/engine/agronomy-field-weather.ts` ~304-326), so water moves
  every tick.
- Ponding, WFPS and tile drainage fall out of the same call.

## Gaps for an agent

- The ET term is reference ET only: it is capped at `et0Mm` and never uses the
  crop coefficient, while the Ky ratio divides by `Kc * et0`. A well-watered
  crop at flowering can therefore never satisfy its own potential ET
  (High, **H2**).
- Water clamped to field capacity is discarded without appearing in
  `waterFlux.drainageMm` or the leaching term (Low, **L4**).
- No tool shows the per-tick water flux (infiltration, runoff, ET, drainage)
  after it settles; the agent sees only pools (Low, **L1**).
- The balance settles whole-field soil, but in the canonical zoned opening the
  settling crop is a zone stand with no water-quality channel (Critical,
  **C1**) - the soil itself is still stepped correctly.

## Verdict

**Functional** for soil water: the day updates soil water rather than holding
it constant. It is not crop-demand-driven, and its flux record under-reports
drainage.
