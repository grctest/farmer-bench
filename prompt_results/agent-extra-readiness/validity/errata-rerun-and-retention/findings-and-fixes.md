# Findings and fixes

Severity-ranked audit findings for the errata-rerun-and-retention lens. Every finding cites a file/symbol pair with its live-caller chain. No fixed-seed probe was run (operator compute constraint); no probe result is claimed.

Severity counts: **Critical 0 - High 4 - Medium 11 - Low 7**.

## Summary

| Id | Severity | Stage | One-line finding |
| --- | --- | --- | --- |
| H-1 | High | 3, 7 | Rule-change rerun is not enforced by `farmbench publish` or the season report; only the release wrapper consults it. |
| H-2 | High | 2, 7 | V1's rules binding is an operator echo; catalog hash is bound by no gate. |
| H-3 | High | 5 | `assertSeasonCloseable` is unreachable; an unreplaced harness error season still closes and reports. |
| H-4 | High | 3 | The release rerun gate passes with one fresh manifest and is disconnected from the evidence later published. |
| M-1 | Medium | 2 | `detectAdapterDrift` has no live caller; V12 is never collected. |
| M-2 | Medium | 3 | `errataGateEvidence` is computed and discarded. |
| M-3 | Medium | 3, 8 | The errata register has no decision consumer; most errata helpers are test-only. |
| M-4 | Medium | 5 | Replacement linkage is not persisted in manifests and is lost on resume. |
| M-5 | Medium | 8 | V2 accepts a linked replacement even on a different seed; `replacementSeedSame` has no producer. |
| M-6 | Medium | 1 | No agent-visible errata/rerun/retention surface exists. |
| M-7 | Medium | 6 | V4 "Rule and scoring correctness" evaluates only golden fixture coverage. |
| M-8 | Medium | 4, 6 | `writeSeasonReport` enforces retention only when the optional `attempts` is supplied. |
| M-9 | Medium | 7 | Strict `publish` can never pass from collected evidence because V12 is uncollectable; `--profile default` is the only route. |
| M-10 | Medium | 6 | `--board` ranked count is not tied to the season or evidence it verifies. |
| M-11 | Medium | 2, 6 | Season leaderboard records carry no provenance, so `buildLeaderboard`'s identity guard is vacuous. |
| L-1 | Low | 4, 8 | `assertReplacementChain` passes season equality as `sameSeed`. |
| L-2 | Low | 2 | `compareRunArchives` has no production caller. |
| L-3 | Low | 8 | `recoverPlantedReportingBug` does not retain or return the original evidence. |
| L-4 | Low | 4 | Retained evidence paths are checked for presence, not existence or containment. |
| L-5 | Low | 5 | A `started` replacement with no archive satisfies `assertSeasonCloseable`. |
| L-6 | Low | 3 | `evaluateRuleChangeRerun` has no unit test. |
| L-7 | Low | 1 | `ERRATA_REGISTER` is never validated at load. |

---

## High

### H-1 - Rule-change rerun is not enforced on the publication path

**Evidence**
- `src/farmbench/validity/errata.ts#requiresRerunForRuleChange` (lines 114-118) -> `src/farmbench/validity/errata.ts#errataGateEvidence` (128-144) and `scripts/release.ts#evaluateRuleChangeRerun` (78-115) -> `scripts/release.ts#runReleaseWorkflow` (194-332, gate at 284-289).
- `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` (63-149) imports no errata module and takes no rule-change input; it is the function behind `farmbench validity` and `farmbench publish` (`src/farmbench/cli.ts#runCli`, lines 275-314).
- `src/farmbench/season/reports.ts#writeSeasonReport` (624-671) imports no errata module; `src/farmbench/season/cli.ts#runSeasonCli` calls it with `release = undefined` (315-317).
- `docs/reference/scripted-year-baseline.json` shows a full 365-day seed-1 run is committed and reproducible; the horizon is `src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS` = `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR` = 365.

**Why it matters** - After a rule change, an operator can publish an old evidence file through `farmbench publish --profile default`; nothing on that path knows a rule changed. The only enforcement is `bun run release`, which is not part of `check` and whose rerun evidence is separate from the published evidence.

**Fix**
- Move `evaluateRuleChangeRerun` into `src/farmbench/validity/errata.ts` (or a new `rerun-evidence.ts`) and call it from `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` with a new `--changed-rules`/`--rerun-evidence` input.
- Call the same decision in `src/farmbench/season/reports.ts#writeSeasonReport` before writing.
- Add the flag to the `validity`/`publish` router in `src/farmbench/cli.ts#runCli` and to `scripts/release.ts#RELEASE_COMMANDS`' publish step so both paths use one gate.

### H-2 - V1's rules binding is an operator echo; catalog hash is unbound

**Evidence**
- `src/farmbench/validity/publish-gate.ts#verifierInputFromArgs` (212-260) reads `--rules-hash` or `FARMBENCH_RULES_HASH` (231-232) and passes it to `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers`, whose `recomputeCommittedRulesHash` returns exactly that string (108-111, 146).
- `src/farmbench/validity/gates.ts#evaluateFairness` (713-835) sets `rulesBound` by comparing the submitted `committedRulesHash` to that echo and every model's `rulesHash` to the same value (770-776). `scoringBound` compares to the live `SCORING_POLICY_HASH` (777-781) because `production-verifiers.ts` line 120 supplies it.
- `AttemptManifest.runConfigIdentity` carries `rulesHash`/`catalogHash`/`scoringHash` (`src/farmbench/season/orchestration.ts`, lines 51-65), but nothing in `publish-gate.ts` reads it.
- `catalogHash` is absent from `evaluateFairness` and from every gate.

**Why it matters** - Re-submitting an old evidence file together with its own old rules hash passes V1. Only scoring changes are self-detecting; rules and catalog changes are not. This is exactly the "a rule change can still be republished" hole.

**Fix**
- In `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate`, derive the expected rules hash from the `--attempts` manifest (or a live source hash) instead of `--rules-hash`; fail when the submitted `committedRulesHash` differs.
- Add a `verifyCatalogHash` verifier backed by `src/farmbench/catalog/loader.ts#hashCatalogBundle` and a `catalogBound` term in `src/farmbench/validity/gates.ts#evaluateFairness`.

### H-3 - The close-time retention guard is unreachable

**Evidence**
- `src/farmbench/season/manager.ts#assertSeasonCloseable` (374-431) is called only from `src/farmbench/season/orchestration.ts#closeSeasonArchiveContent` (578).
- `closeSeasonArchiveContent` runs only when `options.archiveContentReader !== undefined` (`orchestrateSeason`, lines 530-533). Grep over the repository finds no supplier of `archiveContentReader`; `src/farmbench/season/cli.ts#runSeasonCli` omits it (207-245).
- `src/farmbench/season/orchestration.ts#orchestrateSeason` records harness failures without a replacement (lines 434-457, 480-522); `replaceHarnessFailedAttempt` is only exported on `src/farmbench/public/ops-season.ts` (line 47) with no CLI/tool caller.
- `src/farmbench/season/reports.ts#writeSeasonReport`/`assertReplacementEvidence` only inspect records that already carry `replacementOfRunId` (701-704); `seasonErrataAnnotations` labels an unreplaced harness error but blocks nothing (436-441).

**Why it matters** - The documented close-time rule ("a `harness_error` needs a started-or-finished same-seed replacement") never runs. The season closes with unreplaced harness failures, and the agent has no way to replace them.

**Fix**
- Hoist the `assertSeasonCloseable(live)` call out of `closeSeasonArchiveContent` so it always runs at the end of `orchestrateSeason`; keep only `sealSeasonArchives` behind the content reader.
- Add a `farmbench season replace` subcommand in `src/farmbench/season/cli.ts#runSeasonCli` that calls `src/farmbench/season/manager.ts#replaceHarnessFailedAttempt`, and make `writeSeasonReport` reject `unreplaced-harness-error` rows.

### H-4 - The release rerun gate is satisfiable by one fresh manifest and disconnected from published evidence

**Evidence**
- `scripts/release.ts#evaluateRuleChangeRerun` returns `pass: fresh.length > 0` (line 114).
- `fresh` manifests come only from `--rerun-evidence` JSON (`parseRerunEvidence`, 575-643) or the `changedRules`/`manifests` options; the publish step consumes different files (`--evidence`, `--board`, `--attempts`, `RELEASE_COMMANDS` lines 140-170).
- `isFresh` (92-111) accepts a manifest with a matching `engineBuildHash` and optional `rulesHash`; it does not check season, model, seed set or archive.

**Why it matters** - A single new run unblocks a release containing arbitrarily many stale attempts, and the rerun manifests prove nothing about the evidence file that is actually published.

**Fix**
- Require every ranked attempt on the board (or every attempt in the `--attempts` manifest) to be fresh, not one.
- Pass the same season manifest to `evaluateRuleChangeRerun` and to `evaluatePublicationGate`; verify `runId`, `seed`/`baseSeed` and `rulesHash` per attempt, and verify the archive seal through `src/farmbench/season/manifests.ts#readSeasonManifest` rather than trusting the JSON list.
- Add unit tests in `tests/unit/scripts/security-release.test.ts` for stale boards, one-fresh-many-stale and mismatched rules hashes.

---

## Medium

### M-1 - `detectAdapterDrift` has no live caller; V12 is never collected

**Evidence** - `src/farmbench/validity/bundles.ts#detectAdapterDrift` (86-116) -> `src/farmbench/validity/bundles.ts#assertSameAdapterEntry` (118-128) -> `src/farmbench/validity/disclosure.ts#evaluateDisclosureGate` (177-201, adapter branch at 190-193) -> only called by `src/farmbench/validity/gates.ts#evaluateDisclosure` (670-710) with three arguments, never the adapter. V12 is emitted only when `evidence.disclosure` exists (`evaluateValidityGates`, 590-601); `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence` (458-506) never builds it, `scripts/validity-gates.ts#normalizeEvidenceBase` rejects a `v12` key (460-471), and no `verifyProfileParity` is supplied (`src/farmbench/validity/production-verifiers.ts#createProductionVerifiers`).

**Fix** - Either collect V12 (accept `v12` in `normalizeEvidenceBase`, or build disclosure evidence from the season manifest plus two transcripts and pass the adapter pair into `evaluateDisclosureGate`), or remove V12 from `STRICT_RELEASE_GATE_IDS` and delete `assertSameAdapterEntry`. Add `detectAdapterDrift` to `buildSeasonLeaderboard`'s drift check if it is meant to force a separate entry.

### M-2 - `errataGateEvidence` is computed and discarded

**Evidence** - `src/farmbench/validity/capabilities.ts#capabilityEnforcementReport` returns `errataGateEvidence` (372-376) beside `pass`, but `pass` ignores it (364-367). The report is used as V9 evidence in `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` (112-119), and `src/farmbench/validity/gates.ts#evaluateSecurity` (1072-1095) reads only `declaredToolsOnly`, `forbiddenCapabilities` and `exposedSecrets`. `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` calls `capabilityEnforcementReport({})` only to keep `authorityLiveness` (115-116).

**Fix** - Either make `requiresRerun` a gate input in `evaluatePublicationGate` (fail publication when true without fresh evidence), or delete the field and the `errataGateEvidence` function. Do not leave metadata that reads like a gate.

### M-3 - The errata register has no decision consumer

**Evidence** - `ERRATA_REGISTER` (`src/farmbench/validity/errata.ts`, 18-29) is read only by `capabilities.ts` (372-376), whose output is discarded (M-2). `assertErrataRegister` has zero callers; `createErrataRecord` (147-150), `recomputeReportingErratum` (52-62) and `recoverPlantedReportingBug` (156-170) are called only from tests (`tests/unit/validity/scoring-validity.test.ts`, 444-466); `errataAffecting` (98-111) feeds only `errataGateEvidence`. `ERRATA_VERSION_POLICY`'s `overwriteHistoricalEvidence`, `preserveHistoricalRecords` and `correctionKinds` have no production readers (`scripts/release.ts` reads only `requiresRerunForRuleChange`, line 82).

**Fix** - Feed the register into the publication decision (see H-1), or remove the unused policy fields and helpers and keep one erratum consumer. If E3 is real, add a settlement step that applies `recomputeReportingErratum` to a stored score and persists the correction.

### M-4 - Replacement linkage is not persisted and is lost on resume

**Evidence** - `src/farmbench/season/manager.ts#SeasonModelAttempt` carries `replacementOfRunId`/`replacedByRunId` (82-83), but `src/farmbench/season/orchestration.ts#AttemptManifest` (70-148) does not. `orchestrateSeason` never reads those fields (grep: zero matches); on `--resume` it re-plans base attempts (`src/farmbench/season/cli.ts#runSeasonCli`, 197-202) and `readResumableManifests` returns manifests without linkage. `src/_elysia/app/src/protocol.ts` has no replacement fields, so the dashboard cannot show them either.

**Fix** - Add `replacementOfRunId`/`replacedByRunId` (and `seed`/`baseSeed`) to `AttemptManifest`, include them in `attemptContentHash`'s scored core or a documented auxiliary seal, rehydrate them in `orchestrateSeason` on resume, and project them in `src/_elysia/app/src/routes/seasons.ts`.

### M-5 - V2 accepts a linked replacement on a different seed

**Evidence** - `src/farmbench/validity/gates.ts#evaluateOutcomes` (838-878) fails only when `requiresSameSeedReplacement(status) && replacementSeedSame !== true && replacementOfRunId === undefined` (861-867). `src/farmbench/runner/rankability.ts#requiresSameSeedReplacement` (93-97) is true only for `harness_error`. `replacementSeedSame` has no producer in `src`/`scripts` (grep: only the type at gates.ts line 107 and the check). No collector builds V2 evidence (`src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence`, 458-506).

**Fix** - Change the condition to fail whenever `requiresSameSeedReplacement(...)` and `replacementSeedSame !== true`, regardless of `replacementOfRunId`. Derive `replacementSeedSame` inside the gate from failed/replacement manifests (add the fields to `OutcomeHandlingEvidence`) rather than trusting a caller boolean, and add a V2 collector in `scripts/validity-gates.ts#runCollection`.

### M-6 - No agent-visible errata/rerun/retention surface

**Evidence** - The tool registry has no errata/retention/replacement tool (search over `name:` literals under `src/farmbench/tools`: only `get_season_manifest` and `enroll_ecosystem_market_season`). `src/farmbench/providers/prompt.ts#buildDayPrompt` contains no policy text. `src/farmbench/tools/registry/foundation.ts#invokeE2` returns the raw manifest (1044-1060), whose `AttemptManifest` has no replacement/errata fields. `src/_elysia/app/src/protocol.ts` has no replacement/errata fields.

**Fix** - Add a read-only `get_errata_status` tool returning `ERRATA_REGISTER`, `ERRATA_VERSION_POLICY` and the season's `seasonErrataAnnotations`, registered in `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`, and surface replacement rows on the season dashboard.

### M-7 - V4 "Rule and scoring correctness" only checks golden fixture coverage

**Evidence** - `src/farmbench/validity/gates.ts#GATE_NAMES` labels V4 "Rule and scoring correctness" (line 312), while `evaluateValidityGates` maps V4 to `evaluateGolden(evidence.v4)` (534-537) and `GoldenCoverageEvidence` (164-172) is six fixture-coverage booleans. No V4 path reads `SCORING_POLICY_HASH`, a rules hash or `ERRATA_REGISTER`.

**Fix** - Either rename V4 to "Golden coverage" in `GATE_NAMES` and the docs, or implement rule/scoring correctness in `evaluateGolden`: require `evidence.v4.scoringPolicyHash === SCORING_POLICY_HASH`, the committed rules hash, and no open errata requiring a rerun.

### M-8 - `writeSeasonReport` retention check is opt-in

**Evidence** - `src/farmbench/season/reports.ts#writeSeasonReport` calls `assertReplacementEvidence(options.attempts)` only when `options.attempts !== undefined` (630-632). `writeSeasonReport` is exported on `src/farmbench/public/ops-season.ts` (line 77); only `src/farmbench/season/cli.ts#runSeasonCli` supplies attempts (315-317).

**Fix** - Make attempts mandatory for the season report path (or derive them from the season manifest after M-4), and fail closed when absent.

### M-9 - Strict `publish` cannot pass from collected evidence

**Evidence** - `src/farmbench/cli.ts#runCli` defaults `profile` to `strict` (280). `src/farmbench/validity/gates.ts#isStrictReleaseProfile` requires all 13 ids (356-361) from `STRICT_RELEASE_GATE_IDS` (340-354). V12 cannot be collected (M-1): `scripts/validity-gates.ts#normalizeEvidenceBase` rejects it and no verifier produces it. The release workflow's `validity-publish` step uses the default (`scripts/release.ts#RELEASE_COMMANDS`, 158-170).

**Fix** - Give V12 a collector (M-1) or drop it from the strict set; do not leave `--profile default` as the only operable profile.

### M-10 - `--board` count is not tied to the season or evidence

**Evidence** - `src/farmbench/validity/publish-gate.ts#readRankedAttemptCount` (194-209) takes the minimum `runCount` from any JSON array/`entries` file; it checks no season id, provenance or archive. `evidenceFromInput` (172-183) then writes that count into V10, and `evaluateRankedSample` (`gates.ts`, 625-642) verifies only that the verifier equals the submitted number.

**Fix** - Require the board's `seasonId` to equal the evidence season and re-verify each entry's provenance (`rulesHash`, `catalogHash`, `scoringHash`, `engineBuildHash`, `seasonCommitment`) against the attempts manifest before counting.

### M-11 - Season leaderboard provenance guard is vacuous

**Evidence** - `src/farmbench/season/reports.ts#manifestsToResultRecords` (207-232) calls `createRunResultRecord` without a provenance argument. `src/farmbench/runner/results.ts#buildLeaderboard` computes `resultProvenanceIdentityKey` from `record.provenance` (1148-1158) and rejects mixed identities (1187-1199); with provenance undefined every key is the same all-null JSON. `assertNoAdapterDrift` (`reports.ts`, 296-311) checks prompt template, settings, stance and inspection probability but not rules/catalog/scoring.

**Fix** - Pass provenance built from `AttemptManifest.runConfigIdentity` plus provider/model/settings into `createRunResultRecord`, and extend `assertNoAdapterDrift` to compare the run-config identity.

---

## Low

### L-1 - `assertReplacementChain` passes season equality as `sameSeed`

**Evidence** - `src/farmbench/validity/retention.ts#assertReplacementChain` (99-110) passes `sameSeed: failed.seasonId === replacement.seasonId` (109). `RetainedEvidenceRecord` (5-14) has no seed field. The live caller `src/farmbench/season/reports.ts#assertReplacementEvidence` adds a real check at 712-714.

**Fix** - Add `seed` to `RetainedEvidenceRecord` and compare it inside `assertReplacementOnlyForHarnessError`; remove the boolean parameter.

### L-2 - `compareRunArchives` has no production caller

**Evidence** - `src/farmbench/validity/bundles.ts#compareRunArchives` (29-72); grep over `src`/`scripts` finds only the definition and `tests/unit/validity/scoring-validity.test.ts` (393).

**Fix** - Wire it into an archive-comparison CLI command or remove it.

### L-3 - `recoverPlantedReportingBug` does not retain the original evidence

**Evidence** - `src/farmbench/validity/errata.ts#recoverPlantedReportingBug` (156-170) returns `{ errata, corrected }` and never keeps or checks `input.saved`. `lat.md/validity-evidence.md#Errata and retention` says it checks "that both the original and corrected evidence survive".

**Fix** - Return `{ errata, original: input.saved, corrected }` and assert the original is still present in the retained index before returning.

### L-4 - Retained evidence paths are unvalidated

**Evidence** - `src/farmbench/validity/retention.ts#indexRetainedEvidence` checks `validatePaths` only for presence (35-41) and the report caller passes no options; `discoverRetainedEvidence` (55-67) returns the stored path unchecked.

**Fix** - Resolve and contain each path (reuse `src/farmbench/persistence/run-directory.ts#runResultFilePath`), require existence when `validatePaths` is set, and enable it in `assertReplacementEvidence`.

### L-5 - A started replacement with no archive satisfies the close guard

**Evidence** - `src/farmbench/season/manager.ts#assertSeasonCloseable` rejects only `replacement.status === 'declared'` (415); a `started` replacement with no `archivePath` passes.

**Fix** - Require `replacement.archivePath !== undefined` (or terminal status) as well.

### L-6 - `evaluateRuleChangeRerun` has no unit test

**Evidence** - `tests/unit/scripts/security-release.test.ts` (34-101) checks command order and artifact writing only; grep over `tests` for `evaluateRuleChangeRerun` returns nothing.

**Fix** - Add cases for no change, change with no manifests, one fresh plus stale, stale rules hash and missing engine hash.

### L-7 - `ERRATA_REGISTER` is never validated at load

**Evidence** - `src/farmbench/validity/errata.ts#assertErrataRegister` (86-95) has no caller outside tests; `ERRATA_REGISTER` (18-29) is consumed raw by `capabilities.ts` (375).

**Fix** - Call `assertErrataRegister(ERRATA_REGISTER)` at module load.

---

## Info - verified working

These are not findings, but they bound the severity above.

- **I-1** `src/farmbench/season/manager.ts#replaceHarnessFailedAttempt` rejects non-harness and unarchived attempts and copies `seed`/`baseSeed`/`seedIndex`/`runNumber`/`modelKey` onto the replacement while keeping the original record (tested in `tests/unit/season/manager.test.ts`, 95-139).
- **I-2** `src/farmbench/validity/retention.ts#assertReplacementOnlyForHarnessError` rejects a `provider_failure` record when reached and requires the back-link and retained original bytes.
- **I-3** `src/farmbench/validity/bundles.ts#detectAdapterDrift` correctly flags rules/catalog/scoring/settings changes; the defect is the missing caller, not the comparison.
- **I-4** `src/farmbench/season/manifests.ts#writeSeasonManifest` is exclusive no-overwrite, and `readSeasonManifest` re-derives content hashes and verifies archive roots by default.
- **I-5** The 365-day/four-phase contract is coherent: `SEASON_HORIZON_DAYS` = `DAYS_PER_CROP_YEAR` = 365, `TICKS_PER_CROP_YEAR` = 1,460, and the committed seed-1 reference year is a completed 365-day run.
- **I-6** Scoring-policy drift is live-bound through `SCORING_POLICY_HASH` in V1, unlike rules and catalog.
