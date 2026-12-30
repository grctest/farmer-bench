# 03 — Deposition

Does a continuous deposition factor decide how much product reaches the target versus moving off-target?

## The mechanism

`driftDepositionFactor` (`src/farmbench/engine/weather.ts:1725`) is continuous in all four inputs:

- **direction**: `cos²(alignment)`, clamped to 0 at ≥ 90° (upwind is zero);
- **distance**: linear decay `1 - distance / max(2000, maxDistanceM)`;
- **wind**: `0.4 + 0.6 * min(1, windMs / 12)`;
- **buffer**: returns 0 when the target is inside `bufferM`.

It is the single geometric authority behind:

1. **satisfied deposit loss** — `sprayDecisionWeather` builds a synthetic downwind target at `2 × labelBufferM` and feeds `driftFactor` into `sprayCoverageEfficacy` (`src/farmbench/engine/crop-operations.ts:1057-1127`), where each unit of drift removes `0.15` of retained efficacy.
2. **complaint exposure** — `sprayDriftExposureFromGeometry` (`src/farmbench/engine/crop-interventions.ts:287`) projects each neighbour's bearing/distance and prices the seeded complaint roll.
3. **observation** — `driftGeometryReadout` publishes `depositionFactor` for the nearest exposed neighbour.

## What works (`runtime-probed` + arithmetic)

- Day 1 (`windMs 2.5`, `dir 206`, nearest target = 0.4 km creek due south): `depositionFactor = 0.339`. Matches the formula (`cos²(26°) × (1 − 400/2000) × (0.4 + 0.6·2.5/12)`).
- `sprayCoverageEfficacy` is wired: `driftFactor` is read from the real geometry at settlement, so off-target drift reduces retained deposit on the sprayed field, and is not merely a complaint probability.
- The settlement path applies the label buffer scaled by wind, so a larger ticket buffer (`effectData.bufferM`) genuinely zeroes the exposure (`captured by tests/unit/w2-spray.test.ts` — the ticket-buffer test passes).

## What is broken or missing

1. **Opposite wind-direction convention from the complaint-risk authority.** `driftDepositionFactor` aligns the target bearing directly with `windDirectionDeg` (`src/farmbench/engine/weather.ts:1745`), i.e. it treats `windDirectionDeg` as "the bearing the wind blows **toward**". `driftComplaintRisk` (`src/farmbench/engine/community.ts:998`) and `windTowardSensitiveFromBearing` (`src/farmbench/engine/application-constraints.ts:79`) compute `downwind = (windDirectionDeg + 180) % 360`, i.e. "wind comes **from**". The two live authorities therefore point the plume at opposite halves of the field. **High.**
   - Probe evidence (seed `wind-drift`, day 29: `windMs 7`, `dir 7`, nearest target creek at 180°): `driftGeometry` returned `windTowardSensitive: true` **and** `depositionFactor: 0` for the same target in the same payload.
2. **Deposition does not change the application rate or product consumption.** It reduces efficacy by at most `0.15` of retained base efficacy (`sprayCoverageEfficacy`), and it is independent of the label set. That is a continuous effect, but a small one; the prompt's "how much product reaches target versus moving off-target" is only approximately satisfied. **Low (calibration note).**
3. **The deposition readout is only for the single nearest exposed neighbour, not the field's downwind geometry.** If the nearest neighbour is upwind while a farther neighbour is downwind, the published `depositionFactor` is 0 and hides the real exposure. **Low/Medium.**

## Fixes

- Pick one wind-direction convention and state it in `lat.md/weather.md`. If `windDirectionDeg` means "from" (meteorological standard, as in `driftComplaintRisk`), flip `driftDepositionFactor` and the synthetic target in `crop-operations.ts:1070` to use `(windDirectionDeg + 180) % 360`, and fix `work-order-label-checks.ts` `directionDelta` (which currently compares against `bearing` rather than `bearing + 180`). If it means "toward", flip `driftComplaintRisk` and `windTowardSensitiveFromBearing` instead. Whichever is chosen, add a single shared helper (e.g. `downwindBearingDeg(windDirectionDeg)`) and use it in every call site.
- Publish the deposition factor for the **most-aligned** exposed neighbour (not the nearest), or an array per neighbour.
- Add a cross-authority test that feeds the same `(windMs, windDirectionDeg, neighbour bearing)` to `driftDepositionFactor`, `driftComplaintRisk`, `windTowardSensitiveFromBearing` and the label checker and asserts they agree on which side is downwind.

