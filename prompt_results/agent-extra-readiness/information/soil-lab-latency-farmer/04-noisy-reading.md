# Stage 4 — Noisy reading

## Contract

Sampling conditions and IDW interpolation must change the reported value; noise must be seeded and bounded.

## Implementation and live-caller chain

`measureComposite` (`soil-test.ts:690-803`) applies mean-preserving lognormal nutrient error and additive normal pH error scaled by `uncertaintyMultiplier`; warnings from `assessSoilTestSamplingConditions` set it to 2 (`:373-374`). `interpolateSoilTestIdw` (`:512-575`) interpolates only grid-sampled composites with locations.

## Evidence

- **source-verified:** `createSoilTestRecord:368-405` → `measureComposite`; `observe.ts:901-919` is the only IDW caller.
- **runtime-probed:** explicit conditions changed `uncertaintyMultiplier` 1→2; seed 1 noise is deterministic.

## Verdict

**Partial — see [S5](findings-and-fixes.md):** the reading is genuinely noisy and condition-sensitive, but the IDW raster is emitted only for `precision_grid`, is diagnostic-only, and is not consumed by `precisionGridPrescription` (`field-work.ts:858`).

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
