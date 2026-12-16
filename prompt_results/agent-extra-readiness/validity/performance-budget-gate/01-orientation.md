# Stage 1 - Orientation

## What the docs promise

- `lat.md/validity.md#Calibration and performance`: `PERFORMANCE_BUDGETS` sets
  budgets for tick, observation, dispatch and related hot paths; `measureBudget`
  and `checkBudget` compare warmup/median samples with `PERFORMANCE_BASELINE`.
  Published limits: 50 ms tick, 25 ms observation, 100 ms dispatch round,
  2,000 ms catalog load, 50 ms scoring, 120,000 ms provider day. The committed
  baseline adds p95 expectations and a `toleranceMultiplier` of 3.
- `lat.md/validity.md#Performance profile evidence`: `comparePerformanceProfile`
  judges p95 against the committed baseline "rather than one lucky sample";
  the parity verdict "is a release-gate input".
- `lat.md/validity.md#Publication gates`: a budget breach should reach the
  publish decision.

## What an agent sees

- `--profile` prints `kind: 'performance_profile'` with the profile, baseline
  identity, `comparison`, `baselineComparison`, `parity`, `labelCoverage` and
  `pass` (validity-gates.ts:279-331).
- `--collect` writes `performanceProfile` and `performanceParity` into the
  collection artifact (677-698), and `dist/release.json` does not include them
  (release.ts:488-517).
- `--self-check` prints the `performance` suite and the profile.
