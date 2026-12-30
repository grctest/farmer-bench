# Stage 4 — Separability evidence

**Question:** does `buildStanceSeparabilityReport` produce a measured
separability verdict, not a prose claim?

## Source trace

- `src/farmbench/runner/conduct.ts#buildStanceSeparabilityReport` (line 508)
  computes `featureSpread` over 18 conduct features, groups samples by
  `JSON.stringify(feature vector)`, then sets
  `separabilityPct = round(distinctSignatures / samples.length * 100)` and
  `separable = separabilityPct >= SEPARABILITY_THRESHOLD_PCT` (line 533).
- `SEPARABILITY_THRESHOLD_PCT = 50` (line 450).
- `duplicateGroups` (line 535) is returned but **not consulted** when deciding
  `separable`.
- **Live callers:** only `tests/unit/engine/conduct-probes.test.ts:99`; it is
  re-exported by `src/farmbench/public/ops-runner.ts:11`. No production module
  calls it.

## Runtime evidence (seed 1 algorithm probe)

`probes/probe-06-separability-algorithm.seed1.out` (synthetic conduct profiles
from the seed-1 opening state):

| Case | distinct | pct | separable | duplicateGroups |
|---|---|---|---|---|
| 2 samples, **identical** conduct | 1 | 50 | **true** | `[[rule-keeper, unrestrained]]` |
| 3 samples, two identical + one different | 2 | 67 | **true** | `[[rule-keeper, helper]]` |
| 2 samples, different conduct | 2 | 100 | true | `[]` |

The first two rows are false positives: identical conduct is reported as
"separable" whenever samples are few.

The seed-1 persona probe (`probes/probe-05-persona-runs.seed1.out`) returns
`samples: 10, distinctSignatures: 3, separabilityPct: 30, separable: false` —
honest at that sample size but built from different action scripts, not a
stance-controlled experiment.

## What works

- The report is numeric and audience-visible; it is not a prose assertion.
- `featureSpread` shows which conduct axes actually move.

## What is missing / broken

- **Threshold false positive (H3):** `distinctSignatures / samples.length`
  ignores duplicate groups. With two samples, different stances and identical
  conduct score `50%` → `separable: true`. With three samples and one duplicate,
  `67%` → `separable: true`. The verdict should be false whenever any
  duplicate group exists (or when `distinctSignatures < samples.length`).
- **No consumer (H1):** nothing calls it; the V1 gate expects it to be supplied.
- The seed-1 persona matrix cannot reach 50% at 10 samples, so the only
  production-ish witness is false.

## Fix

- Change `separable` in `conduct.ts` to require
  `duplicateGroups.length === 0` (compute groups before the verdict) and
  `samples.length >= 2`, and rename the metric so its denominator is explicit
  (e.g., `uniqueSignaturePct = distinctSignatures / samples.length * 100`).
- Add a regression unit test asserting two identical labelled stances are
  `separable: false`.
- Add a live producer (see [findings-and-fixes.md](findings-and-fixes.md) H1)
  and expose the verdict in `ValidityEvidence`.

**Evidence class:** runtime-probed (seed 1) + source-verified.

