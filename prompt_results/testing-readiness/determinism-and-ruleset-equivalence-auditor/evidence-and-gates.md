# Evidence and gates

Docs: `lat.md/validity.md`; `lat.md/validity-evidence.md#Coverage and methodology`; `lat.md/scoring.md#Rankability and validity gates`.
Source: `src/farmbench/validity/metamorphic.ts`, `nightly-harness.ts`, `gates.ts`, `calibration.ts`, `engine/verification.ts`.

## Observed (source-verified)

- `METAMORPHIC_RELATIONS` (metamorphic.ts:169) is the declarative relation list; `REQUIRED_METAMORPHIC_IDS` (424) enumerates required coverage; `assertMetamorphicCoverage` (541) fails closed on a missing or duplicated id; `runMetamorphicSuite` (234) executes them. The docs count twelve relations spanning warming-monotone GDD, planting optimum, feed-to-milk/gain monotonicity, non-positive round trips, drained-land relief, frost/lodging monotonicity, VPD ordering, wet-spring retention, shatter delay and overstocking penalties.
- `NIGHTLY_EXAMPLE_COUNT = 20_000` (nightly-harness.ts:66) with `NIGHTLY_DRIVER_SAMPLES = 2`; seeds are deterministic `harness-*` ids derived from a master seed through canonical hash + mulberry32. `runNightlyHarness` folds randomized examples, driver determinism/bands, exploit margins, metamorphic failures and end-to-end create/advance/score checks; `blocked` covers zero samples, failure, non-determinism, out-of-band drivers and (with `requireMinimums`) below-minimum counts.
- `buildNightlyArtifact` wraps the report in `schemaVersion: 1` with a canonical `reportHash`, not a pass/fail bit.
- `evaluateValidityGates` (gates.ts:472) evaluates V1-V9 plus conditional V10-V12 and always-on V13; every evidence section is optional in the type and a missing one fails closed. Independent verifiers are required for V1 and V3, so evidence is recomputed rather than trusted.
- Calibration bands are checked by `evaluateCalibrationBands` against `CALIBRATION_BANDS`, with fail-closed deviation reviews; the two `market-analyst-*` bands remain unobserved blockers and `waterlogging-onset` is an unreviewed deviation (documented blockers, not passes).

## Verdict

**Guarded**: the published evidence chain matches the gates described in the docs; the remaining calibration blockers are explicitly published as red, not waived.
