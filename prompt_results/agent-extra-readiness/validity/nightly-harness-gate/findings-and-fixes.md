# Findings and fixes - nightly-harness-gate

Ranked by severity. Source-verified; no runtime probe executed.

---

## NHG-01 - Medium - Release nightly gate samples one day and day drivers only

- **Evidence class:** source-verified
- **File/symbol:** `scripts/validity-gates.ts#runNightly`; `src/farmbench/validity/nightly-harness.ts#runNightlyHarness`
- **Why:** `runNightly` calls `runNightlyHarness({ masterSeed, examples, driverSamples,
  days: 1, requireMinimums })` (`validity-gates.ts:195-201`). `runNightlyHarness` filters
  drivers to `granularity === 'day'` unless `includeYearDrivers === true`
  (`nightly-harness.ts:310-313`) and records `horizonsSampled: [1]` (`:353`). Year-granularity
  drivers and a 365-day horizon are therefore never exercised by the release nightly gate,
  despite the benchmark's season being 365 days.
- **Exact fix:** in the release nightly invocation pass `includeYearDrivers: true` and a
  season-length horizon (or a documented staged horizon), and expose `--days` /
  `--include-year-drivers` in `validity-gates.ts`. Record both in the artifact scope.
- **Positive regression:** the artifact's `yearDriversIncluded` is true and
  `horizonsSampled` contains 365.
- **Negative regression:** with a one-day horizon the harness must not claim year-driver
  coverage (current behaviour); after the fix, a tampered year driver must set `blocked`.

---

## NHG-02 - Medium - Nightly artifact is never compared to a committed baseline

- **Evidence class:** source-verified
- **File/symbol:** `scripts/release.ts#RELEASE_COMMANDS`; `scripts/validity-gates.ts#runNightly`
- **Why:** the release step is `--nightly --require-minimums --out dist/nightly-report.json`
  (`release.ts:170-182`). `--check` (which compares `reportHash` and `seedSetHash` to a prior
  artifact, `validity-gates.ts:213-251`) is not passed, and `--master-seed` defaults to
  `'nightly'` (`:178`). A regression is only caught if it makes a current invariant fail; a
  silently changed seed set or sample composition is not detected as drift.
- **Exact fix:** commit a nightly baseline artifact and pass `--check dist/nightly-baseline.json`
  in the release command (or have `runReleaseWorkflow` perform the comparison), and pin
  `--master-seed` explicitly.
- **Positive regression:** an unchanged harness matches the committed baseline and exits 0.
- **Negative regression:** change one sampled seed and the `artifactCheck.matched === false`
  branch exits 1.

---

## NHG-03 - Low - `publishable` excludes the baseline gate result

- **Evidence class:** source-verified
- **File/symbol:** `scripts/validity-gates.ts#runCollection`
- **Why:** `publishable = report.publishable && verifiersSatisfied && performanceParity.pass`
  (`validity-gates.ts:667-668`) does not include `baselineGate.pass`, yet the script exits 1
  on baseline failure (`:687`). The persisted artifact can therefore report
  `publishable: true` for a run the process marked failed.
- **Exact fix:** include `(baselineGate?.pass ?? true)` in `publishable`, or record a
  separate `baselinePass` field and make `dist/release.json` consumers check it.
- **Positive regression:** passing baseline leaves `publishable` true.
- **Negative regression:** failing baseline yields `publishable: false` and exit 1.

---

## NHG-04 - Low - V11 compares counts, not the seed-set commitment

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/validity/gates.ts#evaluateNightly`
- **Why:** the recomputation check only compares `examples` and `driverSamples`
  (`gates.ts:595-600`); `seedSetHash` is emitted by the harness but not part of the V11
  evidence shape (`gates.ts:247-252`). Two runs with the same counts but different seeds both
  pass V11.
- **Exact fix:** add `seedSetHash` to the `nightly` evidence and require it to equal the
  recomputed value in `evaluateNightly`.
- **Positive regression:** same seed set passes.
- **Negative regression:** a changed `masterSeed` changes `seedSetHash` and fails V11.
