# Stage 6 - Release report

## What the docs promise

`lat.md/validity.md#Publication and validity`: `scripts/release.ts#RELEASE_COMMANDS`
runs validity gates before golden and stops on failure; `dist/release.json`
records version, revision, engine identity, lockfile hash, checks and
validity/nightly results.

## Traced release sequence (source-verified, scripts/release.ts)

1. `runReleaseWorkflow` first calls `assertMetamorphicCoverage()` and
   `assertExploitBotCoverage()` (release.ts:204-205) - enumeration-only asserts.
2. It refuses a dirty tree, compares the engine version with
   `release-manifest.json` `lastSuccessfulRelease`, blocks on
   `engine-version-not-bumped` (283-285) and on `rule-change-rerun` (286-288).
3. `RELEASE_COMMANDS` (release.ts:120-190) then runs: release-metadata,
   security, types, lint, helper-callers, architecture, catalog,
   calibration-report `--evidence-out`, `validity:gates --collect --base
   dist/validity-evidence-input.json ... --baseline committed`,
   `farmbench publish --evidence dist/validity-evidence.json`,
   `validity:gates --nightly --require-minimums`, reference-check, golden,
   cli-help, smoke.
4. `writeReleaseJson` writes `dist/release.json` only when the collection
   artifact says `publishable` (release.ts:457-467) and copies the nightly
   `blocked`/`reportHash` when present (468-517).

## Observations

- The aggregate report is a chain of process exit codes, not a single structured
  decision: `blockedBy` records the first nonzero step (release.ts:294-296).
- The publish step runs **before** the nightly step, so the V11 nightly evidence
  is not part of the `farmbench publish` decision; it can only fail the later
  step and therefore `result.ok`.
- `dist/validity-evidence-input.json` is required by the collection step but has
  no producer in the repo (release.ts:17).

## Assessment

The report is honest about what ran (checks list, blockedBy, rerun summary), and
the artifact is withheld unless the collection was publishable. The nightly gate
is ordered after publication approval rather than inside it.
