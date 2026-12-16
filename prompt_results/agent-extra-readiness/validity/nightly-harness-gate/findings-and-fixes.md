# Findings and fixes - nightly harness gate

## High

### H1. Nightly artifact is never compared against a committed baseline

- Where: `src/farmbench/validity/nightly-harness.ts#buildNightlyArtifact`
  (nightly-harness.ts:422) has one caller, `scripts/validity-gates.ts:207`;
  `--check` (validity-gates.ts:218-256) is supported but no committed artifact
  exists and `RELEASE_COMMANDS` does not pass it (release.ts:170-182).
- Why it matters: a regression that keeps every absolute invariant and band
  green (e.g. a settlement change inside a wide provisional band) is not
  detected; `dist/release.json` stores `reportHash` without ever comparing it.
- Fix: commit `docs/reference/nightly-report.json` (or a seedSetHash+reportHash
  pin), run `--nightly --require-minimums --check docs/reference/nightly-report.json`
  in `RELEASE_COMMANDS`, and require a reviewed regeneration on intentional
  change (same policy as the golden canary).

### H2. Year-granularity drivers are never sampled from the CLI

- Where: `NightlyHarnessOptions.includeYearDrivers` (nightly-harness.ts:77) is
  read at 310-313, but `scripts/validity-gates.ts#runNightly` never sets it and
  there is no CLI flag.
- Why it matters: the year-loop strategies (`survivalist`, `greedy_leveraged`,
  `cash_out`, environmental steward/neglect) are the ones a 365-day regression
  would hit, and the nightly gate reports `yearDriversIncluded: false`.
- Fix: add `--include-year-drivers` and pass it in the release nightly command
  (the cost is bounded by 2 seeds x year drivers).

## Medium

### M1. Nightly runs twice in the release path

- Where: once through `createProductionVerifiers.verifyNightly`
  (production-verifiers.ts:113-115) inside `validity-publish`, once as the
  explicit `nightly-gate` step (release.ts:170-182).
- Fix: collect once, pass the artifact into the evidence, and keep one gate.

### M2. `exampleFailures` is truncated in the console envelope

- Where: validity-gates.ts:263 (`slice(0, 20)`).
- Fix: also print a total count and point at the artifact path (the full list is
  in `artifact.report`).

### M3. `seedSetHash` excludes example seeds

- Where: nightly-harness.ts:355 hashes `{seeds, exploitSeeds}` only.
- Fix: include the 20,000 example seeds (or their commitment) so a seed-set
  change in the example stream is visible in the pinned hash.
