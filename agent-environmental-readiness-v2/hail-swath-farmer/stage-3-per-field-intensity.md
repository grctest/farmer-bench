# Stage 3 — Per-field intensity

See [README.md](README.md). This stage asks whether each field receives its own intensity from its swath position and exposure multiplier. **This is the core broken stage.**

## What works

- `hailDamageForField` (`src/farmbench/engine/weather.ts:1197-1206`) multiplies `regionalIntensity × swathIntensity × hailRiskMultiplier` and clamps to [0,1]; an optional multiplier is honored when supplied.
- `agronomy.ts:939-963` computes `swathIntensity01` from `hailSwathIntensity`, derives `hailRegionalIntensity` from `HAIL_EVENT_INTENSITY[hailSeverity]`, and passes the multiplier from `microclimate` when present.

## What is broken / missing for an agent

1. **Critical — the regional floor erases per-field intensity.** `agronomy.ts:954-963`:

   ```ts
   const hailFieldIntensity = Math.max(
     hailDamageForField({ regionalIntensity: hailRegionalIntensity, swathIntensity: swathIntensity01, ... }),
     hailActive ? hailRegionalIntensity : 0,
   );
   ```

   `hailDamageForField` is at most `hailRegionalIntensity` when the multiplier is 1, so on any active day the floor wins. For the shipped hail event (`src/farmbench/catalog/data/events/events.json`, severity `medium` → 0.7) every field gets `hailFieldIntensity = 0.7` regardless of swath position. The seed-1 probe showing `0.00/0.59/0.70` swath values therefore collapses to `0.7/0.7/0.7` at settlement. "Spared" fields are impossible — exactly the uniform-storm behavior the persona rejects.
2. The same `hailFieldIntensity` feeds the kill gate at `agronomy.ts:1074` (`>= HAIL_KILL_THRESHOLD = 0.6`), so **every** emergence/vegetative stand dies on every field on a medium-severity hail day, not just the in-swath ones. [[lat.md/crops#Planting timing and weather losses]]
3. `microclimate.hailRiskMultiplier` is never written by a tool or opening state (only read at `agronomy.ts:958` and defaulted to 1 at `weather.ts:679`), so the persona's "per-field exposure multiplier" has no live value.

## How to fix

- Remove the second term of the `Math.max` at `agronomy.ts:962`. If a nonzero floor is needed to keep hail consequential, apply it only above a strictly positive swath (e.g. `swathIntensity01 > 0 ? Math.max(damage, minIntensity) : 0`) so out-of-band fields return exactly 0.
- Calibrate `HAIL_EVENT_INTENSITY`/`HAIL_KILL_THRESHOLD` together so a medium event kills only the swath core (intensity ≥ 0.6 inside, < 0.6 outside), then add a two-field seeded integration test (one in-band, one out-of-band) asserting different `hailDamagePct` and different stand survival.
- Populate `hailRiskMultiplier` from a documented field seam with default 1, or remove it from `FieldObservation` if it is not an agent lever.
