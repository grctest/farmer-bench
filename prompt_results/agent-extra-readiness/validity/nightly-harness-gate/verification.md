# Verification - nightly-harness-gate

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", 365 days (shared brief).
**Runtime: not re-probed** - the nightly harness, `bun test`, the check chain, a model provider
and the lat CLI were not run; no dispatcher probe was authorized.

## What was verified

- `runNightlyHarness`, `buildNightlyArtifact` and `NIGHTLY_DRIVER_SAMPLES` are called by
  `scripts/validity-gates.ts#runNightly` (`:195-202`).
- `nightly-gate` is a real `RELEASE_COMMANDS` entry (`release.ts:170-182`) executed by
  `runReleaseWorkflow` (`:290-301`).
- `runNightly` exits 1 when `blocked` or an artifact check mismatches (`validity-gates.ts:271`).
- `runReleaseNightlyHarness` enforces published minimums and is live via
  `collectVerifiedNightlyEvidence` (`evidence.ts:235-250`) called by
  `createProductionVerifiers` (`production-verifiers.ts:94`).
- V11 is evaluated when nightly evidence or a nightly verifier exists (`gates.ts:450-461`,
  `:537-539`).
- The release nightly caller passes `days: 1` and no `includeYearDrivers`
  (`validity-gates.ts:195-201`).
- The release nightly caller passes no `--check` (`release.ts:170-182`).
- `publishable` excludes `baselineGate.pass` (`validity-gates.ts:667-668`, `:687`).
- V11 compares counts only (`gates.ts:595-600`).

## What was not verified

- No nightly run, release run or season was executed. All conclusions are call-graph and
  constant reads.
- Actual `blocked` outcomes for real driver tampering were not observed at runtime.

## rg queries used

- `runReleaseNightlyHarness|nightlyEvidenceFrom|buildNightlyArtifact|runNightlyHarness`
  over `*.ts`.
- `requireExecuted|dominanceSeeds` over `*.ts`.
- `collectVerifiedNightlyEvidence|collectExecutedCoverageEvidence|collectCoverageEvidence`
  over `*.ts`.

## Evidence summary

| Claim | Evidence class |
|---|---|
| Nightly gate is executed by release | source-verified (`release.ts:170-182`, `:290-301`) |
| Blocked nightly exits non-zero | source-verified (`validity-gates.ts:271`) |
| Artifact builder is live | source-verified (`validity-gates.ts:202`) |
| One-day, day-driver scope | source-verified (`validity-gates.ts:195-201`, `nightly-harness.ts:310-313`) |
| No baseline comparison | source-verified (`release.ts:170-182`) |
| Baseline excluded from `publishable` | source-verified (`validity-gates.ts:667-687`) |

## Enhancement pass

Re-verified against current source (no nightly run, season, `bun test`, provider or
lat CLI; no dispatcher probe):

- `runNightly` (`scripts/validity-gates.ts:171-272`): `days: 1`, no `includeYearDrivers`
  (`:195-201`), artifact built at `:202`, `--check` comparison at `:213-251`, exit at
  `:271`.
- `runNightlyHarness` (`src/farmbench/validity/nightly-harness.ts:256-357`): `days`
  default 1 (`:262`), published minimums (`:66-69`), below-minimum block (`:331-338`),
  driver filter (`:310-313`), `horizonsSampled` (`:353`), `seedSetHash` (`:355`).
- `evaluateNightly` (`src/farmbench/validity/gates.ts:583-609`): compares `blocked`,
  `baselinePass`, `examples`, `driverSamples`; no `seedSetHash`.
- Release wiring: `scripts/release.ts:170-182` (nightly step, no `--check`),
  `:290-301` (ordered execution), `:303-312` (release-evidence guard), `:460-467`
  (publishable check before release.json), `:468,:507-514` (nightly summarized).

Could not verify: any actual nightly `blocked` outcome or artifact contents. Queries
used: `options.days|const days|includeYearDrivers` over `nightly-harness.ts`, `--check|nightly-report|NIGHTLY_REPORT`
over `scripts/release.ts`, plus reads of `scripts/validity-gates.ts`,
`nightly-harness.ts`, `gates.ts`, `production-verifiers.ts` and `evidence.ts`.

Evidence-class summary: all enhancement claims are source-verified; nothing was
runtime-probed. Dispositions: 3 confirmed, 1 corrected (NHG-04), 0 invalidated, 0 new.
