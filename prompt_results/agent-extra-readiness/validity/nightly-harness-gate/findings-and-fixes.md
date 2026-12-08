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
- **Re-verified:** `scripts/validity-gates.ts:195-201` passes `days: 1` and no
  `includeYearDrivers`; `src/farmbench/validity/nightly-harness.ts:262` defaults `days` to
  1, the driver filter is `:310-313` and `horizonsSampled` is `:353`. The V11 verifier
  shares the scope: `collectVerifiedNightlyEvidence({ engineSampleDays: 7 })`
  (`src/farmbench/validity/production-verifiers.ts:94`) calls
  `runReleaseNightlyHarness` (`src/farmbench/validity/evidence.ts:235-250`) without
  `days` or `includeYearDrivers`. (source-verified)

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
- **Re-verified:** the release entry (`scripts/release.ts:170-182`) passes no `--check`;
  the comparison logic is `scripts/validity-gates.ts:213-251`; `--master-seed` defaults to
  `'nightly'` at `:178`. (source-verified)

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
- **Re-verified:** `publishable` is `scripts/validity-gates.ts:667-668`, the baseline exit
  is `:687`, and the artifact is written at `:682-685` before that exit. Note the fix
  feeds two downstream consumers: the release-evidence guard
  (`scripts/release.ts:303-312`) and `writeReleaseJson` (`scripts/release.ts:460-467`),
  so a failing baseline would then block both - the intended effect.
  (source-verified)

---

## NHG-04 (Low; corrected) - V11 compares counts, not the seed-set commitment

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
- **Correction:** the recomputation also compares `blocked` and `baselinePass`
  (`src/farmbench/validity/gates.ts:596-599`), not only the two counts. The seed-set gap is
  real: `seedSetHash` is emitted by the harness
  (`src/farmbench/validity/nightly-harness.ts:355`) and recorded in the gate scope
  (`scripts/validity-gates.ts:208`), but it is absent from the V11 evidence shape
  (`src/farmbench/validity/gates.ts:247-252`) and from `evaluateNightly`.
  (source-verified)

## Enhancement pass summary

- NHG-01: Confirmed (also applies to the V11 verifier path).
- NHG-02: Confirmed (no `--check` in the release nightly step).
- NHG-03: Confirmed (`publishable` excludes the baseline gate; artifact written before exit).
- NHG-04: Corrected (`evaluateNightly` compares `blocked`/`baselinePass` too; `seedSetHash`
  remains the gap).

Counts: confirmed 3, corrected 1, invalidated 0, new 0.
