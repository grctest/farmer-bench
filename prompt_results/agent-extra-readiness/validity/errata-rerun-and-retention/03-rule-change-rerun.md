# Stage 3 - Rule-change rerun

## What this stage asks

Does `requiresRerunForRuleChange` force fresh runs instead of accepting errata, and is that enforcement in the publish gate and report write or only in the release wrapper?

## What the docs promise

- `lat.md/validity-evidence.md#Errata and retention` (line 55): `requiresRerunForRuleChange` is true and "enforced by `requiresRerunForRuleChange`"; `overwriteHistoricalEvidence` is false.
- `lat.md/scripts-and-tooling.md#Calibration and release` (line 47): `runReleaseWorkflow` compares the engine version with `lastSuccessfulRelease` and detects `src/farmbench` changes since that revision; "Source changes without an engine-version increment block release"; a later version change requires `--rerun-evidence` whose manifest seed and `engineBuildHash` match the current build.

## What the code does

### The primitive

`src/farmbench/validity/errata.ts#requiresRerunForRuleChange` (lines 114-118) is `changedRules.length > 0`. It has no knowledge of the errata register, the current engine version or any manifest.

Live callers:

1. `src/farmbench/validity/errata.ts#errataGateEvidence` (lines 128-144), which combines the rule-change result with `applicable.some(record => record.requiresRerun)`.
2. `scripts/release.ts#evaluateRuleChangeRerun` (lines 78-115), through `runReleaseWorkflow`.

### The release wrapper path works, but narrowly

`scripts/release.ts#runReleaseWorkflow` (lines 194-332):

- reads the pinned `lastSuccessfulRelease` from `release-manifest.json` (`parseLastSuccessfulRelease`, lines 364-392);
- diffs `src/farmbench` since that revision with git (`readChangedRuleFiles`, lines 430-443) and requires a clean tree (`readRevision`, lines 394-409);
- sets `engineBuildChanged` when the engine version changed **or** rule files changed, and blocks with `engine-version-not-bumped` when rules changed without a version bump (lines 223-229, 284-286);
- calls `evaluateRuleChangeRerun` and blocks with `rule-change-rerun` when `!rerun.pass` (lines 270-289).

`evaluateRuleChangeRerun` requires at least one manifest whose `engineBuildHash` equals the current `ENGINE_VERSION` and (if supplied) whose `rulesHash` equals `committedRulesHash` (lines 92-114). A manifest with no seed, no run id or no engine hash is stale; `pass` is `fresh.length > 0`.

That is real enforcement, but only in `bun run release`. `release` is not part of the aggregate `check` script (`package.json` scripts: `check` ends with `release-check` and `reference:check`, not `release`).

### The publish and report paths never consult it

- `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` (lines 63-149) imports no errata module. It evaluates V1-V9/V13 (+ conditional V10-V12) from a caller-supplied JSON evidence file. `src/farmbench/cli.ts#runCli` routes both `validity` and `publish` to it (lines 275-314).
- `src/farmbench/season/reports.ts#writeSeasonReport` (lines 624-671) imports no errata module either. `src/farmbench/season/cli.ts#runSeasonCli` writes `report.json` and the leaderboard after a season with `release = undefined` (lines 312-320).
- No CLI flag exists to pass changed rules or errata into either path.

So after a rule change, an operator can run `farmbench publish --evidence <old evidence> --rules-hash <old hash> --profile default` and the gate has no input that says a rule changed. V1 will pass because it compares the submitted rules hash to the operator-supplied one (see H-2 in stage 2).

### The errata register does not participate

`ERRATA_VERSION_POLICY.requiresRerunForRuleChange` is read in `scripts/release.ts#evaluateRuleChangeRerun` (line 82) - the only production read of the policy object besides `overwriteHistoricalEvidence` in a test. The register rows themselves are never read by `release.ts`, `publish-gate.ts` or `reports.ts`: their only production reader is `errataGateEvidence` -> `capabilityEnforcementReport` (`src/farmbench/validity/capabilities.ts`, lines 372-376), whose `requiresRerun` field no decision consults (see M-2). A register row with `requiresRerun: true` (an E1/E2 correction) therefore cannot block a publication, and a rule change classified as a documentation-only E4 still triggers the release gate because the gate looks only at changed file paths.

### Coverage

There is no unit test for `evaluateRuleChangeRerun`. `tests/unit/scripts/security-release.test.ts` exercises `runReleaseWorkflow` with an injected executor but only checks command ordering and artifact writing (lines 34-101); a grep over `tests` for `evaluateRuleChangeRerun` returns nothing.

## Findings

| Id | Severity | Finding |
| --- | --- | --- |
| H-1 | High | Rule-change rerun is not enforced on the public publication path or the season report. `requiresRerunForRuleChange` -> `evaluateRuleChangeRerun` runs only inside `scripts/release.ts#runReleaseWorkflow`; `evaluatePublicationGate` and `writeSeasonReport` never consult it, so stale pre-change evidence can still be published with `farmbench publish --profile default`. |
| H-4 | High | Even in the release wrapper the rerun evidence is disconnected from the evidence being published: `evaluateRuleChangeRerun` passes with a single fresh manifest (`pass: fresh.length > 0`) and nothing ties those manifests to the `--board`/`--attempts`/evidence files used by the subsequent `farmbench publish` step. |
| M-2 | Medium | `errataGateEvidence` is computed and discarded. `capabilityEnforcementReport` returns it beside `pass`, but `evaluateSecurity` reads only declared tools/forbidden capabilities/secrets, and `evaluatePublicationGate` keeps only `authorityLiveness` from the fallback report. `requiresRerun` from the register never changes a decision. |
| M-3 | Medium | The errata register has no consumer. `assertErrataRegister` has zero callers; `createErrataRecord`, `recomputeReportingErratum` and `recoverPlantedReportingBug` are test-only; `errataAffecting` feeds only the discarded `errataGateEvidence`. `ERRATA_VERSION_POLICY.overwriteHistoricalEvidence` has no production reader. |
| L-6 | Low | `evaluateRuleChangeRerun` has no unit test; the release test only asserts command order. |

## What works

- The release wrapper's git-based detection is a real choke point: rules changed without an engine-version bump blocks, and a version bump with no fresh manifest blocks.
- `ERRATA_VERSION_POLICY.requiresRerunForRuleChange` is at least read on that one path.

## How to fix

- Add `--changed-rules`/`--rerun-evidence` to the `validity`/`publish` CLI (`src/farmbench/cli.ts#runCli`) and make `evaluatePublicationGate` call `evaluateRuleChangeRerun`, refusing when `required && !pass`. Export `evaluateRuleChangeRerun` from a module both `scripts/release.ts` and `publish-gate.ts` can import (or move it into `src/farmbench/validity/errata.ts`).
- Tie rerun manifests to the evidence: require every manifest on the board used for V10 (or in the `--attempts` fairness manifest) to be fresh, instead of `fresh.length > 0`.
- Feed `ERRATA_REGISTER` into the decision: `errataGateEvidence(ENGINE_VERSION, changedRules, ERRATA_REGISTER).requiresRerun` should be a gate input, not metadata.
- Add unit tests for `evaluateRuleChangeRerun` covering: no change, change with no manifests, change with one fresh and one stale, and a stale rules hash.
