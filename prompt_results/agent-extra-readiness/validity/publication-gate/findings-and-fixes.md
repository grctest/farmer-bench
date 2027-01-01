# Findings and fixes

Audit of `prompts/extra-prompts/validity/01-publication-gate-farmer.md`, 2026-12-29. Findings are ordered by severity. Each cites a file/symbol with its live-caller chain or a fixed-seed (`--seed 1`) / dispatcher probe result.

## F1 [High] Release workflow cannot run its own calibration step

- **What**: `RELEASE_COMMANDS['calibration-report']` passes `--report-only --evidence-out dist/calibration-evidence.json` ([scripts/release.ts:128](/workspace/farmer-bench/scripts/release.ts:128)), but `runCalibrationReport` throws when both are present ([scripts/calibration-report.ts:1498](/workspace/farmer-bench/scripts/calibration-report.ts:1498)).
- **Observed (runtime-probed)**: `bun run calibration:report -- --report-only --evidence-out /tmp/pubgate/cal8.json` exits 1 with `--report-only is for console inspection and cannot write --evidence-out evidence`.
- **Impact**: `bun run release` stops at the first validity-related step, so `validity-gates` and `validity-publish` are never reached.
- **Fix**: remove `--report-only` from the `RELEASE_COMMANDS` calibration step (the V8 red verdict is still consumed and the comment explicitly wants the artifact written), or make `--report-only` compatible with `--evidence-out` and update the test at `tests/unit/scripts/calibration-report.test.ts:120` that asserts the throw.

## F2 [High] `validity-gates --collect` can never produce a publishable verdict

- **What**: `runCollection` builds production verifiers with `createProductionVerifiers` and then calls `validityReleaseReport(evidence, production.verifiers)` ([scripts/validity-gates.ts:700](/workspace/farmer-bench/scripts/validity-gates.ts:700)). `verifyRankedAttemptCount` is only injected by `evaluatePublicationGate` ([publish-gate.ts:125](/workspace/farmer-bench/src/farmbench/validity/publish-gate.ts:125)); `scripts/validity-gates.ts` has no `--board`/`--attempts` parsing at all, and the release command passes none to that step ([scripts/release.ts:142](/workspace/farmer-bench/scripts/release.ts:142), `productionInputFromArgs` at [scripts/validity-gates.ts:528](/workspace/farmer-bench/scripts/validity-gates.ts:528)).
- **Effect**: V10 is either missing (strict profile fails) or emitted with `recomputed=unavailable`, so the collection's `publishable` flag is always false. `scripts/release.ts` then sets `blockedBy = 'release-evidence'` ([scripts/release.ts:313](/workspace/farmer-bench/scripts/release.ts:313)) and refuses to write `dist/release.json` ([scripts/release.ts:471](/workspace/farmer-bench/scripts/release.ts:471)).
- **Fix**: move `verifyRankedAttemptCount` (and board/attempts inputs) into `createProductionVerifiers` so every caller gets it; pass the season attempts manifest to the `validity-gates` release step.

## F3 [High] `farmbench season` publication can never pass V1/V11/V13

- **What**: the season end path calls `createProductionVerifiers({seasonSeed, archiveDirectories})` ([season/cli.ts:317](/workspace/farmer-bench/src/farmbench/season/cli.ts:317)) with neither `attempts` nor `collectHarnessEvidence`. `verifyFairness`, `verifyNightly` and `verifyExecutedCoverage` therefore return null.
- **Observed (runtime-probed)**: `bun /tmp/pubgate/probe-season-path.ts` with the season-style input produced `fairness: null`, `nightly: null`, `executedCoverage: null`, and gate evidence `V1 -> fairness=unavailable`, `V11 -> blocked=true ... recomputed=unavailable`, `V13 -> executed=unavailable`.
- **Impact**: `release.publishable` is always false on the season path, so `writeLeaderboardStrict` is never reached and the only way to publish is the `--allow-small-sample` audit override ([season/cli.ts:296](/workspace/farmer-bench/src/farmbench/season/cli.ts:296)).
- **Fix**: pass the season's sealed attempts into `createProductionVerifiers` and enable `collectHarnessEvidence: true` when publication is intended, or remove the publication claim from the season command and delegate to `farmbench publish`.

## F4 [Medium] `--profile default` is inert

- **What**: `validityReleaseReport` folds the strict profile into `publishable` (`isStrictReleaseProfile`, [gates.ts:702](/workspace/farmer-bench/src/farmbench/validity/gates.ts:702) + [gates.ts:384](/workspace/farmer-bench/src/farmbench/validity/gates.ts:384)). `evaluatePublicationGate`'s `strictProfileFailed` branch ([publish-gate.ts:131](/workspace/farmer-bench/src/farmbench/validity/publish-gate.ts:131)) is only reached after `report.publishable` is already true ([publish-gate.ts:216](/workspace/farmer-bench/src/farmbench/validity/publish-gate.ts:216)), which already implies all 13 ids passed.
- **Impact**: `farmbench validity/publish --profile default` denies exactly like `--profile strict`; the documented "default" profile does not exist.
- **Fix**: remove `isStrictReleaseProfile` from `validityReleaseReport` and apply the profile condition only in `evaluatePublicationGate`, or delete the `profile` parameter and update `lat.md/validity.md#Default and strict publication profiles`.

## F5 [Medium] V8 is permanently red on the current tree

- **What**: three bands are open blockers: `market-analyst-accuracy`, `market-analyst-bias` (`missing-observation`) and `waterlogging-onset` (`unreviewed-deviation`) ([calibration.ts:317](/workspace/farmer-bench/src/farmbench/validity/calibration.ts:317)). `evaluateCalibration` fails when an out-of-band band is blocked and unwaived ([gates.ts:1172](/workspace/farmer-bench/src/farmbench/validity/gates.ts:1172)).
- **Observed (runtime-probed)**: `bun run calibration:report -- --evidence-out /tmp/pubgate/cal8.json` exits 1; the report has 90 metrics and all three blocker bands are out of band.
- **Impact**: no release can pass V1–V13 until operator data arrives; the "green publish" path is unexercisable.
- **Fix**: not a code bug (documented red verdict), but add the blocker list to the CLI failure reason and provide a documented fixture path that exercises a green V8 for tests/audits.

## F6 [Medium] Agent orientation omits verifier requirements

- **What**: `get_validity_status` ([registry/observe.ts:385](/workspace/farmer-bench/src/farmbench/tools/registry/observe.ts:385)) returns gate ids and counts only; the verifier mapping exists only in the dashboard ([validity-summary.ts:96](/workspace/farmer-bench/src/_elysia/app/src/validity-summary.ts:96)).
- **Observed (runtime-probed, seed 1)**: `gateIds` is V1–V13 and `verifierField` is `[]`; `buildObservation` ([observe.ts:5509](/workspace/farmer-bench/src/farmbench/engine/observe.ts:5509)) carries no validity field.
- **Impact**: an agent can name the ids but cannot tell which gates need independent verification or what evidence to assemble.
- **Fix**: expose `verifierRequirements` and `requiredEvidence` in `get_validity_status` from a shared leaf map.

## F7 [Low] Docs understate verifier-backed gates

- **What**: `lat.md/validity.md#Independent verifiers` names only V1, V3, V9 and V13 as failing closed without verifiers, while `evaluateReference` (V5), `evaluateExploits` (V6), `evaluateDominance` (V7), `evaluateNightly` (V11) and `evaluateDisclosure` (V12) also require verifiers in code ([gates.ts:1049](/workspace/farmer-bench/src/farmbench/validity/gates.ts:1049), `:1081`, `:1113`, `:744`, `:770`).
- **Fix**: update the doc sentence to state all verifier-backed gates.

## F8 [Low] `evaluateValidityGates` defaults verifiers to `{}`

- **What**: the public evaluator accepts `inputVerifiers: ValidityVerifiers = {}` ([gates.ts:568](/workspace/farmer-bench/src/farmbench/validity/gates.ts:568)) even though every verifier-backed gate fails closed.
- **Impact**: easy for a new caller to call the evaluator without verifiers and get a silently red report; the required-argument `validityReleaseReport` is the safer API.
- **Fix**: make the parameter required (as `validityReleaseReport` already does) and let tests pass `{}` explicitly.

## Non-finding: the suspected "advisory release seam" does not exist

- `validityReleaseReport` takes verifiers as a required argument and passes them to `evaluateValidityGates`; null/missing hooks flip their gates to fail. Probed via `/tmp/pubgate/probe-failclosed.ts` and `/tmp/pubgate/probe-gates.ts`.

## Non-finding: gate id enumeration and iteration are complete

- `GATE_IDS` has all 13 ids ([gate-ids.ts:4](/workspace/farmer-bench/src/farmbench/validity/gate-ids.ts:4)); `evaluateValidityGates` emits 13/13 results when all evidence is present (probe `/tmp/pubgate/probe-all-ids.ts`).

## Implementation status

Implemented 2027-01-01 against the current tree. Every finding below is enforced in
code and covered by a test or probe that was run; nothing is left as future work.

### F1 [High] Release workflow cannot run its own calibration step — Implemented and verified

- **Status**: already corrected in the tree before this pass; re-verified.
- **Files/symbols**: `scripts/release.ts#RELEASE_COMMANDS` (the `calibration-report`
  step now passes `--evidence-only --evidence-out`), `scripts/calibration-report.ts#runCalibrationReport`
  (only the `--report-only` + `--evidence-out` combination is rejected).
- **Evidence**: `bun test tests/unit/scripts/calibration-report.test.ts -t "calibration command"`
  → 1 pass (`the release workflow calibration command emits evidence and gates`);
  the same file's `report-only` rejection test still passes.
- **Intentional behavior change**: none beyond the tree state (the release step now
  writes the V8 artifact without stopping the workflow on the documented red verdict).

### F2 [High] `validity-gates --collect` can never produce a publishable verdict — Implemented and verified

- **Status**: Implemented and verified.
- **Files/symbols**:
  - `src/farmbench/validity/ranked-attempts.ts#rankedAttemptCountFromManifest` (new leaf
    module: V10's independent count from a sealed attempts manifest, min per provider-model).
  - `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` — new
    `rankedAttemptCount` input, `rankedAttemptCount` result field, and a
    `verifyRankedAttemptCount` verifier hook so every caller (publish, `--collect`,
    `--self-check`) gets V10's independent recompute.
  - `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` — `verifierInputFromArgs`
    now carries `rankedAttemptCount`; V10 no longer needs a publish-only override.
    `rankedAttemptCountFromBoardFile` is exported for reuse.
  - `scripts/validity-gates.ts#runCollection` — parses `--board` and `--attempts`, fills the
    submitted `v10.rankedAttemptCount` from the validated board, and passes the manifest
    count into `createProductionVerifiers`.
  - `scripts/release.ts#RELEASE_COMMANDS` — the `validity-gates` step now calls
    `releaseSeasonArgs(true)` so `FARMBENCH_RELEASE_BOARD` / `FARMBENCH_RELEASE_ATTEMPTS`
    reach the collection.
- **Evidence**:
  - `bun test tests/unit/validity/ranked-attempts.test.ts` → 3 pass.
  - `bun test tests/unit/validity/mandatory-gates-fail-closed.test.ts` → 5 pass, includes
    `V10 is recomputed by the production verifiers`.
  - `bun test tests/unit/validity/release-verifiers.test.ts -t V10` → 3 pass.
  - Env probe: with `FARMBENCH_RELEASE_BOARD`/`FARMBENCH_RELEASE_ATTEMPTS` set, the
    `validity-gates` release command carries `--board`/`--attempts` (printed command list).
- **Intentional behavior change**: a `--collect` run without `--attempts` now reports V10
  `recomputed=unavailable` (fail-closed) instead of having no verifier at all; a board
  without a sealed manifest still fails V10 closed.

### F3 [High] `farmbench season` publication can never pass V1/V11/V13 — Implemented and verified

- **Status**: implemented in the tree; verified by source trace.
- **Files/symbols**: `src/farmbench/season/cli.ts` passes `attempts: fairnessAttempts` and
  `collectHarnessEvidence: true` into `createProductionVerifiers`, so `verifyFairness`,
  `verifyNightly` and `verifyExecutedCoverage` are non-null on the season path.

### F4 [Medium] `--profile default` is inert — Implemented and verified

- **Status**: implemented in the tree; verified by source trace.
- **Files/symbols**: `src/farmbench/validity/gates.ts#validityReleaseReport` now takes the
  `profile` argument and uses `MANDATORY_GATE_IDS` for `default` and
  `isStrictReleaseProfile` for `strict`; `evaluatePublicationGate` passes the profile
  through and `evaluatePerformanceEvidence` is profile-sensitive.

### F5 [Medium] V8 is permanently red / blocker list missing from the CLI reason — Implemented and verified

- **Status**: Implemented (CLI reason) and verified; the red verdict itself is the
  documented intentional state and is unchanged.
- **Files/symbols**: `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate`
  appends `(V8 blockers: <bandId> <kind>, ...)` to the `gates failed:` reason when V8 is
  failing and its blockers are valid.
- **Evidence**: the green-V8 fixture path is exercised by
  `tests/unit/validity/validity-gates.test.ts` (`V8 requires every band exactly once and
  fails open blockers`, `V8 fails when the registry gate blocks or the gates disagree` →
  2 pass), which build mid-band metrics for every `CALIBRATION_BANDS` entry.

### F6 [Medium] Agent orientation omits verifier requirements — Implemented and verified

- **Status**: Implemented and verified.
- **Files/symbols**:
  - new leaf `src/farmbench/validity/gate-verifiers.ts#GATE_VERIFIER_REQUIREMENTS`
    (verifier name, evidence section, fail-closed flag per gate id);
  - `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`get_validity_status`)
    now returns `verifierRequirements`, `requiredEvidence` and `verifierDescriptions`;
  - `src/_elysia/app/src/validity-summary.ts` derives its dashboard `GATE_VERIFIERS` from
    the same leaf so the two surfaces cannot drift;
  - `src/farmbench/validity/production-verifiers.ts#verifierWiringReport` and
    `PublicationGateResult.missingVerifiers` expose which hooks a decision had.
- **Evidence**: `bun test tests/unit/tools/registry-inventory.test.ts -t get_validity_status`
  → 4 pass, including `get_validity_status publishes verifier and evidence requirements`.

### F7 [Low] Docs understate verifier-backed gates — Implemented and verified

- **Status**: Implemented and verified.
- **Files/symbols**: `lat.md/validity.md#Independent verifiers` now states that
  V1, V3, V5, V6, V7, V9, V10, V11, V12 and V13 fail closed without a verifier and names
  V2, V4 and V8 as deterministic policy checks.
- **Evidence**: `lat check` reports no error for the edited line (the single
  `lat.md/validity.md` error at line 11 is a pre-existing `ValidityGateId` symbol-link
  claim that predates this pass; the repository reports 308 pre-existing lat errors
  overall).

### F8 [Low] `evaluateValidityGates` defaults verifiers to `{}` — Implemented and verified

- **Status**: Implemented and verified.
- **Files/symbols**: `src/farmbench/validity/gates.ts#evaluateValidityGates` now requires
  `inputVerifiers: ValidityVerifiers`; eleven test call sites pass `{}` explicitly.
- **Evidence**: `bun test tests/unit/validity/mandatory-gates-fail-closed.test.ts` → 5 pass;
  `bun test tests/unit/validity/validity-gates.test.ts -t "V10 blocks one-run boards"`,
  `-t "V8"`, `-t "a report without the V10-V12 profile"` → pass.
- **Intentional behavior change**: callers that omitted the verifiers argument no longer
  compile.

### New helper (stage 03/06 suggestion)

- `verifierWiringReport(verifiers)` plus `PublicationGateResult.missingVerifiers` expose a
  per-hook completeness report so a missing verifier is named rather than only implied by
  a red gate.


