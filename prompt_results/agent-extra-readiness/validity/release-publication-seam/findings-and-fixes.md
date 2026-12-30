# Findings and fixes

Audit of `prompts/extra-prompts/validity/10-release-publication-seam-farmer.md`
on 2026-12-30. Findings are ordered by severity. Each cites a file/symbol with
its live-caller chain, or a fixed-seed (`--seed 1`) probe showing the observed
result (raw probes under [probes/](probes/)).

## F1 [Critical] Result-record schema drift rejects every settled season attempt

- **What**: the engine emits `fieldTileNavCents` and
  `npcCapacityAdjustmentCents` in the NAV breakdown
  ([src/farmbench/engine/scoring.ts:105](/workspace/farmer-bench/src/farmbench/engine/scoring.ts:105),
  `:107`), but `NavBreakdownSchema`
  ([src/farmbench/runner/results.ts:94](/workspace/farmer-bench/src/farmbench/runner/results.ts:94))
  has `additionalProperties: false` and omits both. `validateRunResultRecord`
  ([src/farmbench/runner/results.ts:469](/workspace/farmer-bench/src/farmbench/runner/results.ts:469))
  throws `Invalid run result record: /score/opening must NOT have additional
  properties...` on every scored attempt.
- **Caller chain**: `runSeasonCli` → `orchestrateSeason` → attempt write →
  `validateRunResultRecord`; then `loadRunResultRecords`
  ([results.ts:997](/workspace/farmer-bench/src/farmbench/runner/results.ts:997))
  from [src/farmbench/season/cli.ts:298](/workspace/farmer-bench/src/farmbench/season/cli.ts:298)
  fails `ENOENT ... /results`.
- **Observed (runtime-probed, seed 1)**:
  `farmbench season --provider mock --seed 1 --runs 1 --days 365` → exit 1;
  `probes/probe-season-seed1-365.progress.jsonl` shows both the attempt and its
  replacement `failed`/`harness_error` with the schema message;
  `probes/probe-schema-drift.seed1.out` names the two extra keys; the existing
  suite fails 4 tests for the same reason (`probes/probe-season-tests.out`).
- **Impact**: no season result, archive, report or validity evidence can be
  produced; the entire publication seam is unreachable end-to-end.
- **Fix**: add to `NavBreakdownSchema` in
  [src/farmbench/runner/results.ts:94](/workspace/farmer-bench/src/farmbench/runner/results.ts:94):
  `fieldTileNavCents: Type.Optional(MoneySchema)` and
  `npcCapacityAdjustmentCents: Type.Optional(MoneySchema)`; then re-run the
  seed-1 365-day season probe.

## F2 [High] `farmbench leaderboard` writes a board without any validity gate

- **What**: `runLeaderboard`
  ([src/farmbench/cli/commands/leaderboard.ts:48](/workspace/farmer-bench/src/farmbench/cli/commands/leaderboard.ts:48))
  calls `buildSeasonLeaderboard(manifest.attempts)` and then
  `writeLeaderboard(settings.dataDir, leaderboard, seasonId)`
  ([leaderboard.ts:67](/workspace/farmer-bench/src/farmbench/cli/commands/leaderboard.ts:67)).
  It never imports or calls `validityReleaseReport`/`evaluatePublicationGate`;
  `warnSmallBoard` only writes an advisory message and the command still writes
  and exits 0.
- **Caller chain**: `farmbench leaderboard <season-id>` →
  [src/farmbench/cli.ts](/workspace/farmer-bench/src/farmbench/cli.ts) →
  `runLeaderboard`.
- **Impact**: an official leaderboard can be published while V1–V9 (and V10)
  are red, bypassing the season command's gate and the publish CLI.
- **Fix**: route `runLeaderboard` through `evaluatePublicationGate` (or only
  write when a publishable `validity.json` is present), and keep the advisory
  warning for display.

## F3 [High] Release workflow stops at `calibration-report` before any validity step

- **What**: `RELEASE_COMMANDS`'s calibration step passes
  `--report-only --evidence-out dist/calibration-evidence.json`
  ([scripts/release.ts:128](/workspace/farmer-bench/scripts/release.ts:128)),
  but `runCalibrationReport` rejects that combination
  ([scripts/calibration-report.ts:1498](/workspace/farmer-bench/scripts/calibration-report.ts:1498)).
- **Caller chain**: `bun run release` → `runReleaseWorkflow`
  ([scripts/release.ts:198](/workspace/farmer-bench/scripts/release.ts:198)) →
  `RELEASE_COMMANDS` → `calibration-report` step.
- **Observed (runtime-probed)**:
  `bun run calibration:report -- --report-only --evidence-out /tmp/rps-probe/cal8.json`
  → exit 1 with `--report-only is for console inspection and cannot write
  --evidence-out evidence`.
- **Impact**: `validity-gates`, `validity-publish`, `nightly-gate` and the
  `--seed 1` smoke step are never reached from `bun run release`.
- **Fix**: drop `--report-only` from the command at
  [scripts/release.ts:128](/workspace/farmer-bench/scripts/release.ts:128) so
  the V8 artifact is written with its red verdict, or allow the combination in
  `scripts/calibration-report.ts`.

## F4 [High] `validity:gates --collect` can never produce `publishable: true` (V10 verifier missing)

- **What**: `runCollection` ([scripts/validity-gates.ts:604](/workspace/farmer-bench/scripts/validity-gates.ts:604))
  calls `validityReleaseReport(evidence, production.verifiers)` at
  `scripts/validity-gates.ts:706`. `verifyRankedAttemptCount` is injected only
  by `evaluatePublicationGate`
  ([src/farmbench/validity/publish-gate.ts:125](/workspace/farmer-bench/src/farmbench/validity/publish-gate.ts:125));
  `createProductionVerifiers`
  ([src/farmbench/validity/production-verifiers.ts:111](/workspace/farmer-bench/src/farmbench/validity/production-verifiers.ts:111))
  does not define it, and the release step passes no `--board`/`--attempts`
  (`releaseSeasonArgs()` with `includeBoard=false`,
  [scripts/release.ts:40](/workspace/farmer-bench/scripts/release.ts:40)).
- **Caller chain**: `runReleaseWorkflow` →
  `validity:gates --collect --base ... --baseline committed` → `runCollection`.
- **Observed**: `bun run validity:gates --collect` timed out at 300 s in this
  probe (no verdict captured); source shows the V10 gate has
  `recomputed='verifier missing'` or V10 is absent (strict profile) in this
  path, and `scripts/release.ts:313` marks `blockedBy = 'release-evidence'`
  when `validityCollection.publishable !== true`.
- **Impact**: the release workflow's evidence step cannot approve publication,
  so `dist/release.json` is never written and `lastSuccessfulRelease` never
  advances.
- **Fix**: add `verifyRankedAttemptCount` (and board/attempts inputs) to
  `createProductionVerifiers` or to `runCollection`, and pass
  `releaseSeasonArgs(true)` to the `validity-gates` step.

## F5 [High] `farmbench season` publication path permanently fails V1/V11/V13

- **What**: `runSeasonCli` builds verifiers with
  `createProductionVerifiers({ seasonSeed, archiveDirectories })`
  ([src/farmbench/season/cli.ts:317](/workspace/farmer-bench/src/farmbench/season/cli.ts:317))
  — no `attempts`, no `collectHarnessEvidence`. `verifyFairness` therefore
  recomputes from empty attempts, `verifyNightly` and `verifyExecutedCoverage`
  return null. Combined with the external-evidence gates (V2/V4/V5/V8/V9/V10/
  V12 require `--validity-evidence`), `release.publishable` is always false.
- **Caller chain**: `farmbench season` → `runSeasonCli` → `validityReleaseReport`
  at [src/farmbench/season/cli.ts:323](/workspace/farmer-bench/src/farmbench/season/cli.ts:323).
- **Observed (runtime-probed)**: `farmbench publish` on minimal evidence shows
  the same gate ids fail when verifier results are null
  (`probes/probe-publish-minimal.summary.json`: V1,V11,V13 among the failing
  list; `verifierResults.seasonSeedCommitment: null`, `executedCoverage: null`,
  `nightly: null`).
- **Impact**: the season command can never write an official leaderboard
  without external evidence and a harness collection; the only path that
  writes one is the `--allow-small-sample` bypass (F8).
- **Fix**: pass the sealed attempts manifest and enable
  `collectHarnessEvidence: true` when publication is intended, or delegate
  publication to `farmbench publish` and remove the duplicated gate call.

## F6 [Medium] Dominance sweeps above four seeds fail V7 as a verifier mismatch

- **What**: `collectSeasonEvidence` honours `dominanceSeeds`, but
  `createProductionVerifiers` hardcodes `collectDominanceEvidence(4)`
  ([src/farmbench/validity/production-verifiers.ts:140](/workspace/farmer-bench/src/farmbench/validity/production-verifiers.ts:140)).
- **Caller chain**: `season --validity-evidence` / `season evidence
  --dominance-seeds N` → `collectSeasonEvidence` → `validityReleaseReport`
  with `production.verifiers.verifyDominance`.
- **Observed (runtime-probed, seed 1)**:
  `probes/probe-dominance-seam.seed1.out` —
  `evidenceSeeds: 5`, `v7Pass: false`,
  `"strategies=23; seeds=5; obviousRiskFreeDominant=false; recomputed=mismatch"`.
- **Impact**: only exactly four dominance seeds can pass; stricter sweeps are
  rejected, so `--dominance-seeds 5..1000` is unusable.
- **Fix**: thread the requested count into `ProductionVerifierInput` and
  `createProductionVerifiers`, or accept any recomputed count ≥ 4.

## F7 [Medium] `writeSeasonReport`'s gate is dormant on the live season path

- **What**: `runSeasonCli` calls
  `writeSeasonReport(reportPath, report, undefined, ...)`
  ([src/farmbench/season/cli.ts:373](/workspace/farmer-bench/src/farmbench/season/cli.ts:373))
  and `buildSeasonReport` is not given `validity`, so
  `report.validity`/`release` are both undefined and
  `assertPublishableValidity` in `writeSeasonReport` never runs. Gates live
  only in a sibling `validity.json` written at `season/cli.ts:375`.
- **Caller chain**: `farmbench season` → `runSeasonCli` →
  `writeSeasonReport`.
- **Observed (runtime-probed, seed 1)**: `probes/probe-report-seam.seed1.out`
  — `writeSeasonReport` throws `Cannot write a non-publishable season report:
  V7` when given a failing validity, and writes when validity is omitted.
- **Impact**: `report.json` is silent about gate outcomes; a consumer reading
  only the report cannot tell whether the season is publishable.
- **Fix**: pass `release` into `writeSeasonReport` (or set
  `report.validity`) and include the gate results in the report artifact, with
  the audit write policy made explicit.

## F8 [Medium] `--allow-small-sample` bypasses validity and still writes the leaderboard

- **What**: `runSeasonCli` skips the `validityReleaseReport` block when
  `allowSmallSample === true` ([src/farmbench/season/cli.ts:296](/workspace/farmer-bench/src/farmbench/season/cli.ts:296)),
  builds the report without `publication: true` (`cli.ts:347`) and still calls
  `writeLeaderboardStrict` (`cli.ts:395`).
- **Caller chain**: `farmbench season --allow-small-sample` →
  `runSeasonCli`.
- **Observed / reasoning**: source-verified; the validated option description
  itself says "Keep the annotated small-sample board instead of refusing to
  publish it" ([season/cli.ts:119](/workspace/farmer-bench/src/farmbench/season/cli.ts:119)).
- **Impact**: an override path writes a leaderboard with no V1–V13 gate check.
- **Fix**: keep the audit board out of the official leaderboard write, or
  require an explicit operator override plus `unverified: true` annotation.

## F9 [Medium] Agent orientation omits publication preconditions

- **What**: `get_validity_status`
  ([src/farmbench/tools/registry/observe.ts:385](/workspace/farmer-bench/src/farmbench/tools/registry/observe.ts:385))
  returns gate ids and `publicationCommand: 'farmbench validity [--profile
  strict|default]'` only; no dominance minimum, no verifier requirements, no
  `publish`/`season evidence` command. `buildObservation`
  ([src/farmbench/engine/observe.ts:5509](/workspace/farmer-bench/src/farmbench/engine/observe.ts:5509))
  has no validity/publication field.
- **Observed (runtime-probed, seed 1)**: `probes/probe-orientation.seed1.out`
  — `getValidityStatus` keys are `gateIds, strictGateIds, schemaRollout,
  authority, catalogProvenance, publicationCommand`; `observationSeamKeys: []`.
- **Impact**: a farmer agent can name the gate ids but cannot see that V7
  needs four dominance seeds, which gates need independent verifiers, or which
  command publishes.
- **Fix**: add `dominanceSeedMinimum`, verifier requirements, and the
  `farmbench publish` / `farmbench season evidence` commands to the tool and
  expose the gate decision in the season-manifest readout.

## F10 [Low] `collectSeasonEvidence` returns only a V3/V6/V7 fragment, not V1–V9 status

- **What**: `collectSeasonEvidence`
  ([src/farmbench/season/reports.ts:508](/workspace/farmer-bench/src/farmbench/season/reports.ts:508))
  returns `{ archives, exploits, dominance, pass }`; the season CLI maps this
  to `{v3, v6, v7}` ([season/cli.ts:543](/workspace/farmer-bench/src/farmbench/season/cli.ts:543)).
  V1/V2/V4/V5/V8/V9/V10–V13 remain caller-supplied.
- **Observed (runtime-probed, seed 1)**: `probes/probe-dominance-seam.seed1.out`
  — the collector's returned evidence has `dominance` but no gate-list; the CLI
  only assembles gates later in `validityReleaseReport`.
- **Impact**: the prompt's expectation that evidence collection includes V1–V9
  status is not met; a caller must know to combine external sections.
- **Fix**: return the composed `ValidityReleaseReport` (results with pass +
  evidence) from `runSeasonEvidenceCli`, or document the fragment as partial.

## Non-findings (verified, not defects)

- **`validityReleaseReport` is not dead/advisory**: live callers exist in
  [season/cli.ts:323](/workspace/farmer-bench/src/farmbench/season/cli.ts:323),
  [validity/publish-gate.ts:128](/workspace/farmer-bench/src/farmbench/validity/publish-gate.ts:128),
  [scripts/validity-gates.ts:706](/workspace/farmer-bench/scripts/validity-gates.ts:706)
  and [validity/evidence.ts:435](/workspace/farmer-bench/src/farmbench/validity/evidence.ts:435).
- **The default dominanceSeeds is now 4 and satisfies V7** (the prompt's
  premise that the default cannot satisfy V7 is outdated):
  [season/reports.ts:515](/workspace/farmer-bench/src/farmbench/season/reports.ts:515).
- **Below-4 dominance is blocked at three layers** (CLI flag min 4, collector
  `RangeError`, V7 minimum) — `probes/probe-dominance-seam.seed1.out` and
  `probes/probe-season-evidence-dominance3.err`.
- **`buildSeasonLeaderboard` consumes only rankable attempts** and throws when
  none exist — `probes/probe-report-seam.seed1.out`.
- **`RELEASE_COMMANDS` is not dead**: used by `runReleaseWorkflow`
  ([scripts/release.ts:295](/workspace/farmer-bench/scripts/release.ts:295)) and
  `runReleaseCheck` (`scripts/release-check.ts:84`).
- **`validity:gates --profile default`** is inert in the same way noted by the
  publication-gate audit; not retested here.

