# Stage 2 - Water balance

## What works (source-verified)

- `src/farmbench/engine/soil.ts#updateSoilWithFlux` is a real water balance:
  infiltration capped by texture/OM and elapsed hours, runoff, gravity
  drainage, tile drainage, ET bounded by plant-available water, and a clamp
  between wilting point and field capacity. It validates its inputs and asserts
  the nutrient balance after the update.
- The agronomy pass calls it with quarter-day precipitation (`/4`), quarter-day
  et0 (`/4`, x1.5 under drought), `hours: 6` and the field's air temperature, so
  water moves every tick (resolved F1 in the texture audit).
- Ponds, WFPS and drainage all fall out of the same call.

## Gaps for an agent

- The `hoursScale` applies to gravity drainage but not to the daily N processes
  (see the nitrogen audit) - for the water lens this is correct, but the ET
  term uses `et0Mm` as supplied, i.e. the caller must have divided it, which it
  does.
- No tool shows the per-tick water flux (infiltration, runoff, ET, drainage)
  after it settles; the agent sees only pools (Low). Fix: publish the last
  `SoilWaterFlux` in the field observation.

## Verdict

**Functional**: the day updates soil water rather than holding it constant.
