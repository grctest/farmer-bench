# Stage 4 — Damage

See [README.md](README.md). This stage asks whether swath intensity becomes real stand damage through a hail damage factor, with harder-hit fields losing more.

## What works

- `src/farmbench/engine/yield.ts#hailDamageFactor` (`:362-381`) applies stage weights (`planted 0.3, emergence 0.85, vegetative 0.7, flowering 0.6, grain_fill 0.45, mature 0.25`) and returns `1 - intensity × weight`. It is **now imported and called** in the live path at `agronomy.ts:964-972` with `hailFieldIntensity` and `field.cropStand.stage` — the previously dead helper is wired ([[lat.md/crops#Yield and harvest]]).
- `hailQualityFactor` multiplies `physicalQualityRaw` at `agronomy.ts:998`; the result is clamped and accumulated into `cumulativeQuality` via `advanceFieldCrop` (`:1190-1233`), so hail really reduces realized yield.
- The stand-kill gate is real: at `agronomy.ts:1073-1081` an emergence/vegetative stand with `hailFieldIntensity >= HAIL_KILL_THRESHOLD (0.6)` is set to `stage:'failed'`, `deathCause:'hail'`, `cumulativeQuality ≤ 0.02` (`:1123-1136`). A regression test exists at `tests/unit/engine/implementation-gaps-closure-phase3.test.ts:251-281`.
- Post-damage telemetry `hailDamagePct: (1 - hailQualityFactor) * 100` is stored on the stand at `agronomy.ts:1171-1173` (via `withStandTelemetry`, `crop-zones.ts:1243`) and alerted at `observe-alerts.ts:828-835`.

## What is broken / missing for an agent

1. **Harder-hit fields do not lose more**, because the input intensity is identical on all fields once an event is active (see [stage-3](stage-3-per-field-intensity.md), `agronomy.ts:954-963`). The stage-weighted curve is live but fed a constant; only `stand.stage` differentiates fields.
2. With medium severity (0.7) above the kill threshold (0.6), **all young stands die on all fields** — the "only in-swath fields are shredded" comment at `agronomy.ts:1078-1079` does not hold at runtime.
3. Graded damage for mature/grain_fill stands is small by design (`hailDamageFactor` weight 0.25-0.45 at intensity 0.7 → 7-18% quality), but since the intensity cannot vary, there is no field-level gradient for the agent to exploit.

## How to fix

- Fix the intensity floor at `agronomy.ts:962` first; then verify `hailDamageFactor` produces a monotonic spread of `hailDamagePct` across fields in a seeded two-field test.
- Add a test asserting that an out-of-band mature field has `hailDamagePct === 0` while an in-band field has > 0, and that only in-band young stands get `deathCause:'hail'`.
