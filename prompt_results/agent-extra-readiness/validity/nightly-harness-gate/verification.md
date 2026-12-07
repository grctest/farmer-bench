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
