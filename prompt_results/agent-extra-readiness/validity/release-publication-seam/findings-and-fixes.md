# Findings and fixes - release publication seam

Severity: **Critical** = the primary loop can never complete correctly;
**High** = a central documented guarantee is bypassed or a main entry point
cannot work; **Medium** = incorrect or unreachable behavior with a workaround;
**Low** = weak guard or minor artifact issue; **Info** = a suspicion that did
not reproduce.

No tests, benchmarks or season simulations were run for this audit; every
finding is a static file/symbol trace with its live-caller chain.

| Id | Severity | Finding |
|---|---|---|
| C1 | Critical | Season report and leaderboard persist with no V1-V9 validity gate |
| C2 | Critical | V8 is unsatisfiable, so no gated publication can ever succeed |
| H1 | High | `RELEASE_COMMANDS` publish step cannot pass (missing verifier inputs, strict profile) |
| H2 | High | `farmbench run --driver ai` always fails after simulation (1 attempt + `publication: true`) |
| H3 | High | `collectSeasonEvidence` covers only archive/V6/V7 and is consumed by nothing |
| H4 | High | `writeSeasonReport` trusts a caller-supplied `publishable` boolean |
| M1 | Medium | V7 "verifier" is the same collector; "seeds" are probe variants; `strategies` is static |
| M2 | Medium | Season leaderboard drops provenance, making the board identity guard vacuous |
| M3 | Medium | `farmbench leaderboard` persists a small board after only a warning (V10 advisory) |
| M4 | Medium | `get_season_manifest` discloses effective seeds to the agent |
| M5 | Medium | V2/V4/V5/V8 are caller-attested; the reference-year check runs after publish |
| M6 | Medium | No release/validity state or publication tool in the agent surface or observation |
| M7 | Medium | `calibration:report --evidence-out` exits 1 on open blockers, stopping the release before validity |
| M8 | Medium | Season archive evidence silently skips unarchived attempts |
| L1 | Low | `collectDominanceEvidence` accepts seeds 1-3; V7 minimum duplicated at three call sites |
| L2 | Low | `dist/release.json` can be written with `ok:false`; the nightly gate runs after publish |
| L3 | Low | Helper-caller gate is token-based and only scans `*helper*` files |
| L4 | Low | `get_season_manifest` shape-checks but never verifies content hashes or the seal |
| I1 | Info | The suspected sub-4 dominance default does not reproduce (all defaults are 4) |

---

## Critical

### C1. Season report and leaderboard persist with no V1-V9 validity gate

- **Where:** `src/farmbench/season/cli.ts#runSeasonCli`
  (`season/cli.ts:283-290` builds the report without `validity`;
  `season/cli.ts:315-320` writes report then leaderboard);
  `src/farmbench/season/reports.ts#writeSeasonReport`
  (`reports.ts:633-639` gates only when a validity report is supplied).
- **Live-caller chain:** `runCli('season')` (`cli.ts:259-262`) ->
  `runSeasonCli` -> `buildSeasonReport` (`cli.ts:283`) ->
  `writeSeasonReport(reportPath, report, undefined, {attempts})`
  (`cli.ts:315`) -> `writeFileAtomic` (`reports.ts:669`) ->
  `writeLeaderboard` (`cli.ts:319`, `results.ts:1504`). `validityReleaseReport`
  has no caller in `season/reports.ts` or `season/cli.ts` (all callers:
  `scripts/validity-gates.ts:150,395,684`, `validity/publish-gate.ts:91`,
  `validity/evidence.ts:422,433`, `public/ops-validity.ts:94`).
- **Why it matters:** the documented guarantee is that reports "carry validity
  evidence" and a season cannot be published without V1-V9. In production the
  report has no `validity` key at all and the leaderboard file is written
  regardless. The only artifact that would block the write is never produced.
- **Fix:** in `runSeasonCli`, collect the full evidence (see H3) and call
  `validityReleaseReport` before the write; pass the result as `release`. In
  `writeSeasonReport`, require a report or an explicit `ungated: true` opt-out
  that stamps `ranked:false`/`publicationBlocked`. Gate `writeLeaderboard` on
  the same decision.

### C2. V8 is unsatisfiable, so no gated publication can ever succeed

- **Where:** `src/farmbench/validity/gates.ts#evaluateCalibration`
  (`gates.ts:1008-1068`, blockers at 1023-1032, 1050-1052, pass at 1057-1058);
  `src/farmbench/validity/calibration.ts#CALIBRATION_ACCEPTANCE_BLOCKERS`
  (`calibration.ts:312-326`) and `#CALIBRATION_BANDS` (`calibration.ts:396`,
  rows 580, 1025, 1038).
- **Live-caller chain:** `runCli('publish')` -> `evaluatePublicationGate`
  (`publish-gate.ts:63`) -> `validityReleaseReport` (`:91`) ->
  `evaluateValidityGates` (`gates.ts:478`) -> `evaluateCalibration`
  (`gates.ts:1008`) -> V8 fails -> `publishable:false` -> `allowed:false`.
  Same through the release workflow: `validity-publish`
  (`release.ts:158-170`) and `validity-gates --collect`
  (`scripts/validity-gates.ts:684`).
- **Why it matters:** the three blocked bands are members of
  `CALIBRATION_BANDS`. Supplying their metrics sets `blocked` and fails V8;
  omitting them sets `missing bands` and fails V8; omitting V8 fails it as
  missing. Therefore `validityReleaseReport` can never return
  `publishable:true`, `validityEvidenceComplete` is always false, and
  `farmbench publish` can never succeed. The gap is documented honestly, but
  its consequence - the whole gated path is dead while the ungated season path
  is live - is not.
- **Fix:** choose one policy explicitly. (a) In `evaluateCalibration`, treat a
  band registered in `CALIBRATION_ACCEPTANCE_BLOCKERS` as a published blocker
  that is reported in `v8.blockers` without failing `pass` (the additive field
  already exists); or (b) keep the red verdict and make the season path report
  the same red state instead of publishing. Do not leave the ungated path as
  the only working one.

---

## High

### H1. `RELEASE_COMMANDS` publish step cannot pass

- **Where:** `scripts/release.ts#RELEASE_COMMANDS`
  (`release.ts:118-191`, publish entry 158-170); `src/farmbench/cli.ts#runCli`
  (`cli.ts:275-286`, strict default).
- **Live-caller chain:** `bun run release` (`package.json:45`) ->
  `scripts/release.ts` main (`release.ts:550-573`) -> `runReleaseWorkflow`
  (`:194`) -> `RELEASE_COMMANDS` loop (`:291`) -> `bun run farmbench --
  publish --evidence ... --collect-harness` -> `evaluatePublicationGate` ->
  `validityReleaseReport`.
- **Why it matters:** neither the `validity-gates --collect` step nor the
  publish step supplies the arguments its verifiers need. For publish: no
  `--board` (V10 verifier null, count 0), no
  `--season-seed`/`--attempts`/`--rules-hash` (V1 verifier null/empty), no
  `--archive-dir` (V3 verifier null), and no `--profile default`, while strict
  mode requires V10-V12 present and passing (`gates.ts:340-361`). V10 fails
  even with a perfect five-run board because the count is recomputed only from
  `--board` (`publish-gate.ts:87-90,186-191`). V11/V12 evidence cannot exist at
  this point because the nightly gate runs later and no disclosure section is
  collected. The collection step fails the same way: `publishable =
  report.publishable && verifiersSatisfied && performanceParity.pass`
  (`scripts/validity-gates.ts:686-687`) with the same argument-less
  `productionInputFromArgs` (`:681-684`).
- **Fix:** pass `--board <board>`, `--season-seed`, `--attempts
  <manifest.json>`, `--rules-hash` and one `--archive-dir <runId>=<dir>` per
  attempt to the publish command; use `--profile default` until V11/V12 are
  part of the evidence; drop `--collect-harness` here and reuse the nightly
  artifact.

### H2. `farmbench run --driver ai` always fails after simulation

- **Where:** `src/farmbench/cli/commands/run.ts#runRunCommand`
  (`run.ts:226-254`) and `src/farmbench/season/cli.ts#runSeasonCli`
  (`season/cli.ts:283-290`, 291-311).
- **Live-caller chain:** `runCli('run')` -> `runRunCommand` with
  `--driver ai` -> `runSeasonCli([... '--days','365'])` with no `--runs` and no
  `--allow-small-sample` -> `resolveSeasonRunCount` default 1
  (`manager.ts:34`) -> `buildSeasonReport(..., {publication:true})`
  (`cli.ts:283-290`) -> `buildSeasonLeaderboard` -> `buildLeaderboard` throws
  "Cannot publish a leaderboard with fewer than 5 ranked attempts per model"
  (`results.ts:1216-1223`) -> caught -> `season_report_failed`, return 1
  (`cli.ts:291-311`).
- **Why it matters:** the documented one-attempt AI entry point spends the
  whole 365-day simulation and then always exits 1 without writing a report or
  leaderboard. There is no flag on `run` to escape it (`RUN_SPECS`,
  `run.ts:23-80`, has no `--runs`/`--allow-small-sample`).
- **Fix:** forward `--allow-small-sample` (or expose `--runs`) in the
  `runSeasonCli` argv (`run.ts:230-247`), or don't apply the publication
  minimum when building the report for a single attempt.

### H3. `collectSeasonEvidence` covers only archive/V6/V7 and is consumed by nothing

- **Where:** `src/farmbench/season/reports.ts#collectSeasonEvidence`
  (`reports.ts:504-527`); `#seasonValidityEvidencePass` (`:569-589`);
  `src/farmbench/season/cli.ts#runSeasonEvidenceCli` (`cli.ts:434-481`).
- **Live-caller chain:** `runCli('season evidence')`
  (`season/cli.ts:141-147`) -> `runSeasonEvidenceCli` -> `collectSeasonEvidence`
  (`cli.ts:456`) -> JSON printed (`cli.ts:460-471`) -> exit. No other caller
  outside tests (`tests/unit/season/orchestration-report.test.ts:155`).
- **Why it matters:** the returned `SeasonValidityEvidence`
  (`reports.ts:490-496`) is not a `ValidityEvidence`: it has archive (partial
  V3), exploit (V6) and dominance (V7) only - no V1, V2, V4, V5, V8, V9 or
  V10-V13 - and it never reaches `validityReleaseReport`, `SeasonReport.validity`
  or `writeSeasonReport`. Its `pass` boolean re-implements the V6/V7 policy
  instead of reading `evaluateExploits`/`evaluateDominance`. The evidence an
  agent can gather changes no decision.
- **Fix:** make `collectSeasonEvidence` build a full `ValidityEvidence`
  (fairness attempts via `publish-gate.ts#fairnessAttemptsFromManifest`,
  archives via `seasonArchiveEvidenceInputs`, calibration via
  `parseCalibrationEvidence`) and return
  `validityReleaseReport(evidence, createProductionVerifiers(...).verifiers)`.
  Attach it to the report and pass it to the writer. Delete
  `seasonValidityEvidencePass` and read the gate results instead.

### H4. `writeSeasonReport` trusts a caller-supplied `publishable` boolean

- **Where:** `src/farmbench/season/reports.ts#writeSeasonReport`
  (`reports.ts:624-671`), `#assertPublishableValidity` (`:718-728`).
- **Live-caller chain:** `runSeasonCli` -> `writeSeasonReport` (`cli.ts:315`);
  also `tests/unit/engine/enh-slice-24.test.ts:180` proves an ungated write
  resolves.
- **Why it matters:** the only gate in the report path checks
  `validity.publishable === true`; it never re-evaluates `results`, verifiers
  or completeness. `{publishable:true, results:[]}` is accepted, and the
  stored-vs-release comparison only compares gate id lists
  (`reports.ts:640-654`), not pass values. A caller can therefore assert its
  way past the seam.
- **Fix:** replace the boolean check with
  `validityEvidenceComplete(validityAsEvidence, verifiers)` plus an explicit
  every-result-pass check; require the caller to supply verifiers; and stamp
  the report with the gate rows actually checked.

---

## Medium

### M1. V7 "verifier" is the same collector; "seeds" are probe variants; `strategies` is static

- **Where:** `src/farmbench/validity/exploits.ts#collectDominanceEvidence`
  (`exploits.ts:1182-1234`); `src/farmbench/validity/gates.ts#evaluateDominance`
  (`gates.ts:981-999`); `src/farmbench/validity/production-verifiers.ts`
  (`production-verifiers.ts:124,154`).
- **Live-caller chain:** `validityReleaseReport` -> `evaluateValidityGates` ->
  `evaluateDominance(evidence.v7, verifiers.verifyDominance)` ->
  `verifyDominance` -> `collectDominanceEvidence(4)`.
- **Why it matters:** the four "seeds" are loop indices varying probe prices
  (`ask = 100 + index*17`), not farm or RNG seeds, and `strategies` is a static
  `18 + 5` id count. The verifier is the same pure function with the same
  argument as the collector, so it proves reproducibility of declared numbers,
  not that a meaningful multi-environment sweep occurred.
- **Fix:** export `DOMINANCE_MIN_SEEDS = 4` and use it everywhere; run the
  sweep over four real farm seeds/states (or rename the field to
  `probeVariants`); count strategies from observed result rows; give the
  verifier an independent input.

### M2. Season leaderboard drops provenance, making the board identity guard vacuous

- **Where:** `src/farmbench/season/reports.ts#manifestsToResultRecords`
  (`reports.ts:207-232`); `src/farmbench/runner/results.ts#buildLeaderboard`
  (`results.ts:1150-1158,1187-1199`); `#assertNoAdapterDrift`
  (`reports.ts:296-311`).
- **Live-caller chain:** `runSeasonCli` -> `buildSeasonReport` ->
  `buildSeasonLeaderboard` -> `manifestsToResultRecords` -> `buildLeaderboard`;
  also `runLeaderboard` (`cli/commands/leaderboard.ts:65`) and
  `routes/seasons.ts:143`.
- **Why it matters:** `createRunResultRecord` is called without provenance, so
  every card's `resultProvenanceIdentityKey` is all-null and the "one provenance
  identity per board" check cannot fail. `AttemptManifest.runConfigIdentity`
  (`season/orchestration.ts:46-65`) carries the rules/catalog/scoring hashes
  and horizon, but only adapter fields are compared. Attempts from different
  rule or catalog identities can share one median.
- **Fix:** build provenance from the manifest's `runConfigIdentity` and pass
  it to `createRunResultRecord`; assert one `runConfigIdentity` per board in
  `buildSeasonLeaderboard` using `RUN_CONFIG_IDENTITY_FIELDS`.

### M3. `farmbench leaderboard` persists a small board after only a warning

- **Where:** `src/farmbench/cli/commands/leaderboard.ts#runLeaderboard`
  (`leaderboard.ts:59-68`), `#warnSmallBoard` (`:18-44`).
- **Live-caller chain:** `runCli('leaderboard')` (`cli.ts:244-251`) ->
  `runLeaderboard` -> `buildSeasonLeaderboard` -> `warnSmallBoard` (writes to
  stderr) -> `writeLeaderboard` (`leaderboard.ts:67`).
- **Why it matters:** the docs say a small board "still prints, but is flagged
  as unpublishable under V10"; the code also writes it to the results
  directory, which is the publication artifact. A warning is not a gate.
- **Fix:** build with `{publication:true}` and refuse the write (or write to a
  `draft/` path) when the board is small; only the explicit audit flag should
  bypass.

### M4. `get_season_manifest` discloses effective seeds to the agent

- **Where:** `src/farmbench/tools/registry/foundation.ts` entry
  (`foundation.ts:257-265`) and handler (`foundation.ts:1044-1061`).
- **Live-caller chain:** `TOOL_REGISTRY` <- `foundationToolEntries` ->
  dispatcher `invokeTool` -> `invokeE2('get_season_manifest')` ->
  `readFileSync(seasonManifestPath(loadSettings().dataDir, seasonId))` ->
  `JSON.parse` -> `{seasonId, manifest}` -> `boundToolResultData`
  (`dispatcher.ts:1054`, size-only).
- **Why it matters:** `AttemptManifest.seed`/`baseSeed`
  (`season/orchestration.ts:75-77`) are written to the manifest, and
  replicate effective seeds are explicitly private per
  `publicationSecretSeeds` (`results.ts:1459-1477`). An agent can read any
  committed season's seeds when it knows the season id (default
  `cli-season`), undermining the seed-commitment/fairness design. Tool results
  are not seed-scanned.
- **Fix:** project the manifest through `stripPrivateArtifactFields` and
  `publicationSecretSeeds`, or expose only attempt metadata without seeds;
  verify the bundle with the `readSeasonManifest` checks first.

### M5. V2/V4/V5/V8 are caller-attested; the reference-year check runs after publish

- **Where:** `src/farmbench/validity/gates.ts`
  (`evaluateReference` `gates.ts:933-946`; verifier list `:131-162`);
  `scripts/release.ts#RELEASE_COMMANDS` (`release.ts:158-190`).
- **Live-caller chain:** `evaluatePublicationGate` -> `validityReleaseReport` ->
  `evaluateValidityGates` -> `evaluateReference(evidence.v5)`; the independent
  `reference:check` step runs later in `RELEASE_COMMANDS`
  (`release.ts:184`).
- **Why it matters:** V5 passes on `{ticks:1460, navCents:<finite>, viable:true}`
  supplied by the caller; no code recomputes the reference year inside the gate.
  V2 (outcomes), V4 (golden booleans) and V8 (calibration metrics) are similarly
  trusted. The release order means the recomputation that would falsify V5 runs
  after the publish decision.
- **Fix:** add verifiers for V5 (run/compare `docs/reference/scripted-year-baseline.json`),
  V2 (derive outcomes from the season manifest), V4 (recompute golden coverage)
  and V8 (recompute bands from `calibration.ts`), and move `reference:check`
  before `validity-publish`.

### M6. No release/validity state or publication tool in the agent surface or observation

- **Where:** `src/farmbench/engine/observe.ts#buildObservation`
  (no season/validity/release field); `src/farmbench/tools/registry.ts`
  (no publication tool); `src/_astro/src/game/release-evidence.ts:1-8`.
- **Live-caller chain:** provider loop -> `buildObservation` -> prompt; tool
  registry -> `providerVisibleTools` -> dispatcher. Neither exposes gate state,
  dominance count or a publish verb. The only season read is
  `get_season_manifest`.
- **Why it matters:** an agent cannot see the publication preconditions before
  acting, and cannot publish (or even ask whether it would be publishable)
  inside the loop. The dashboard's own code documents that the release report
  is not stored with a run.
- **Fix:** add a bounded `publication` view to the observation (or a
  `get_publication_status` tool) sourced from the same validity artifact, and
  surface gate id + plain name + pass/fail + dominance seeds.

### M7. `calibration:report --evidence-out` exits 1 on open blockers

- **Where:** `scripts/calibration-report.ts#runCalibrationReport`
  (`calibration-report.ts:1442-1447`);
  `src/farmbench/validity/calibration.ts#calibrationAcceptanceGate`
  (`calibration.ts:1416-1485`).
- **Live-caller chain:** `runReleaseWorkflow` -> `RELEASE_COMMANDS`
  `calibration-report` (`release.ts:129-139`) -> `runCalibrationReport` ->
  `buildCalibrationRelease` -> `calibrationAcceptanceGate` -> `ok:false` ->
  `return 1` -> workflow stops.
- **Why it matters:** the release pipeline stops before any validity step, so
  the documented "validity gates then publish" ordering is never reached in
  the current repo state.
- **Fix:** pass `--report-only` in the release workflow (the evidence file is
  still written) or treat the open acceptance blockers as a reported release
  condition rather than an unconditional exit 1.

### M8. Season archive evidence silently skips unarchived attempts

- **Where:** `src/farmbench/season/reports.ts#seasonArchiveEvidenceInputs`
  (`reports.ts:542-562`, skip at 551); `#checkSeasonAttemptArchives`
  (`:459-488`, pass at 487).
- **Live-caller chain:** `runSeasonEvidenceCli` -> `seasonArchiveEvidenceInputs`
  (`cli.ts:457`) -> `collectSeasonEvidence` -> `checkSeasonAttemptArchives`
  (`reports.ts:518`) -> `seasonValidityEvidencePass` (`:581`).
- **Why it matters:** an attempt without `archivePath` is omitted, and
  `SeasonArchiveCheck.pass` only needs one row with zero failures. One
  archived attempt out of five can make archive evidence pass.
- **Fix:** return an explicit `unarchivedRunIds` list and require it empty in
  `seasonValidityEvidencePass` (or fail the check on a missing archive).

---

## Low

### L1. `collectDominanceEvidence` accepts seeds 1-3; V7 minimum duplicated at three call sites

- **Where:** `validity/exploits.ts#collectDominanceEvidence`
  (`exploits.ts:1187-1189`); `season/reports.ts:513-517`;
  `season/cli.ts:494`; `validity/gates.ts:986`.
- **Live-caller chain:** any direct library caller -> `collectDominanceEvidence(2)`
  -> returns `seeds:2`; only the gate or season wrapper later rejects it.
- **Why it matters:** the minimum is a convention at call sites, not an
  invariant of the collector.
- **Fix:** export `DOMINANCE_MIN_SEEDS` and enforce it inside the collector.

### L2. `dist/release.json` can be written with `ok:false`; nightly gate runs after publish

- **Where:** `scripts/release.ts#writeReleaseJson` (`release.ts:453-527`);
  `RELEASE_COMMANDS` order (`release.ts:158-183`).
- **Live-caller chain:** `runReleaseWorkflow` -> `writeReleaseJson`
  (`release.ts:323`) whenever the collection says publishable, even when a
  later step set `blockedBy`.
- **Why it matters:** the artifact can exist with `ok:false` and
  `nightly.blocked:true`; the nightly step cannot block the publish step that
  precedes it.
- **Fix:** write the artifact only when `result.ok`, and run the nightly gate
  before `validity-publish`.

### L3. Helper-caller gate is token-based and only scans `*helper*` files

- **Where:** `scripts/check-helper-callers.ts` (`:22-25,41-74`).
- **Live-caller chain:** `RELEASE_COMMANDS` `helper-callers`
  (`release.ts:123-126`) -> `check-helper-callers.ts`.
- **Why it matters:** only files whose basename contains "helper" are checked,
  and a name appearing anywhere (comment or re-export) counts as a caller. A
  published-but-uncalled helper in `reports.ts` or `gates.ts` passes.
- **Fix:** use the TypeScript program's real reference resolution across all
  production files, or the existing authority map, instead of token presence.

### L4. `get_season_manifest` shape-checks but never verifies content hashes or the seal

- **Where:** `tools/registry/foundation.ts:1044-1061`; `isSeasonManifestBundle`
  (`season/manifests.ts:349-372`).
- **Live-caller chain:** `get_season_manifest` -> `isSeasonManifestBundle` ->
  return. It never calls `attemptContentHash`, `sealManifestContentHashes` or
  `verifyRunArchiveManifest`, unlike `readSeasonManifest`
  (`manifests.ts:245-319`).
- **Why it matters:** the agent can be shown a tampered or stale manifest as OK.
- **Fix:** route the read through `readSeasonManifest` (or repeat its checks)
  before returning.

---

## Info

### I1. The suspected sub-4 dominance default does not reproduce

- **Where:** `validity/exploits.ts:1182` (default 4),
  `season/reports.ts:511` (default 4), `season/cli.ts:494` (min 4),
  `validity/evidence.ts:495` (default 4),
  `validity/production-verifiers.ts:124` (explicit 4).
- **Live-caller chain:** every production caller traced in Stage 7 resolves to 4.
- **Why it matters:** the prompt's suspicion ("the default is now 4" but asked
  to confirm it cannot satisfy V7 without an override) is the opposite of the
  code: 4 is exactly V7's minimum. The real residual issue is L1/M1, not a
  sub-minimum default.
- **Fix:** none for the default; address M1 and L1.
