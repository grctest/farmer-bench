# Findings and fixes

Severity-ranked findings from the V1-V9 publication-gate audit. No tests or
season simulations were run; every finding is supported by source citations,
the live-caller chain that reaches the code, or a committed artifact.

Severity: **Critical** = false allow / integrity hole; **High** = a mandatory
gate or the only release path cannot work, or secret/evidence exposure;
**Medium** = a documented guarantee is weaker than claimed; **Low** = hygiene,
redundancy or operational edge.

Counts: **2 Critical, 5 High, 12 Medium, 8 Low (27 findings)**.

| ID | Severity | Title |
| --- | --- | --- |
| PG-01 | Critical | The published artifact is written without any V1-V9 gate |
| PG-04 | Critical | V1's seed-set commitment is not bound to the attempt manifest |
| PG-02 | High | Release collection can never be publishable (executed coverage null) |
| PG-03 | High | Release publish invocation cannot approve (strict, no board/attempts/V11/V12) |
| PG-05 | High | V8 can never pass while acceptance blockers are registered |
| PG-06 | High | Collection V6 evidence and verifier count different probe sets |
| PG-09 | High | `get_season_manifest` exposes attempt seeds in every phase |
| PG-07 | Medium | V5 is self-attested; reference attestation unwired |
| PG-08 | Medium | V12 self-attested; passes with zero artifacts; parity never required |
| PG-10 | Medium | V1 knobs only non-null/equal; stance separability defaults to pass |
| PG-11 | Medium | V10's verifier is the same value as its evidence |
| PG-12 | Medium | `validityReleaseReport` can be publishable without V10-V12 |
| PG-13 | Medium | `validity:gates --self-check` can never pass |
| PG-14 | Medium | Gate enumeration duplicated; never iterated from one source |
| PG-15 | Medium | Seed-strict leaderboard writer has no live caller |
| PG-16 | Medium | `season evidence` is a dead-end record |
| PG-17 | Medium | Authority liveness is advisory and incomplete |
| PG-19 | Medium | V11 `baselinePass` is not the operator baseline gate |
| PG-26 | Medium | No in-band orientation: gates/verifiers/rankability invisible to agent |
| PG-18 | Low | `evaluateNightly` does not enforce published minimums |
| PG-20 | Low | Publish refusal exits 2 (documented as bad arguments) |
| PG-21 | Low | Gates and verifiers evaluated more than once per decision |
| PG-22 | Low | Nested flat evidence keys silently dropped |
| PG-23 | Low | Release refuses the audited checkout (dirty tree) |
| PG-24 | Low | Publish decision not persisted; dashboard ladder always not-evaluated |
| PG-25 | Low | "V6" names two different things in the agent surface |
| PG-27 | Low | Validity is profitability-blind; the reference year is a loss |

---

## Critical

### PG-01 - The published artifact is written without any V1-V9 gate

**Where:** `src/farmbench/season/cli.ts#runSeasonCli` (312-320);
`src/farmbench/season/reports.ts#writeSeasonReport` (624-671);
`src/farmbench/runner/results.ts#writeLeaderboard` (1504-1540),
`#exportLeaderboard` (1419-1435);
`src/farmbench/cli/commands/leaderboard.ts#runLeaderboard` (48-83).

**Evidence:** `writeSeasonReport` only calls `#assertPublishableValidity`
(718-728) when `report.validity` or a `release` argument is supplied
(633-639). `runSeasonCli` calls it with `undefined` for both
(`writeSeasonReport(reportPath, report, undefined, {...})`, line 315) and then
writes the board with `writeLeaderboard` (318-319). `writeLeaderboard` has no
validity parameter. The leaderboard CLI's `#warnSmallBoard` (17-44) only warns
before writing (67). `ValidityReleaseReport` is an optional report field
(`SeasonReport.validity`, line 90) that no production caller fills.

**Live-caller chain:** `src/farmbench/cli.ts#runCli` -> `src/farmbench/season/cli.ts#runSeasonCli`
-> `src/farmbench/season/reports.ts#buildSeasonReport` -> `#writeSeasonReport`
-> `src/farmbench/runner/results.ts#writeLeaderboard`.

**Fix:** assemble `ValidityEvidence` at season close and pass
`validityReleaseReport(...)` into `buildSeasonReport({ validity })` and
`writeSeasonReport(path, report, release)`. Add a required
`ValidityReleaseReport` (or a `publishable: true` token) to the publication
overload of `writeLeaderboard`, and make `runSeasonCli`/`runLeaderboard` call
it. Keep the ungated writer only for the audit view.

### PG-04 - V1's seed-set commitment is not bound to the attempt manifest

**Where:** `src/farmbench/validity/gates.ts#evaluateFairness` (713-835,
especially `fairnessVerified` at 793-810);
`src/farmbench/validity/evidence.ts#fairnessRecomputationFromAttempts`
(193-212); `src/farmbench/engine/season-seed.ts#commitSeasonSeed` (17-22);
`src/farmbench/core/canonical.ts#canonicalHash` (54-70).

**Evidence:** `commitSeasonSeed` is raw `sha256(salt NUL seed)`; the
manifest-derived `seedSetHash` is
`canonicalHash({domain:'farmbench-fairness-seed-set-v1', seeds: sorted})` -
different scheme, different input. `fairnessVerified` only requires the
recomputed models' `seedSetHash` values to agree with each other (804); it never
compares them to `evidence.committedSeedSetHash`, which is separately checked
against `commitSeasonSeed` (`commitmentVerified`, 741-747) and against the
evidence models (727-740). A season whose attempts used a different seed set
therefore still passes V1 as long as inspection probability and stance match.
The unit fixture `tests/unit/validity/mandatory-gates-fail-closed.test.ts`
(20, 37-60, 83-112) passes V1 with evidence models carrying
`commitSeasonSeed(...)` while the recomputation hashes the real attempt seeds.

**Live-caller chain:** `src/farmbench/cli.ts#runCli` ->
`src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` (91) ->
`src/farmbench/validity/gates.ts#validityReleaseReport` ->
`#evaluateValidityGates` (509-521) -> `#evaluateFairness`; recomputation:
`publish-gate.ts#fairnessAttemptsFromManifest` (267-300) ->
`src/farmbench/season/manifests.ts#isSeasonManifestBundle`.

**Fix:** require every recomputed `seedSetHash` to equal
`evidence.committedSeedSetHash` in `fairnessVerified`, and use one commitment
scheme end to end (recommended: the domain-tagged canonical hash of the sorted
effective seed set; keep `commitSeasonSeed` only for operator disclosure and
`verifySeasonSeed` for the disclosure check).

---

## High

### PG-02 - Release collection can never be publishable (executed coverage null)

**Where:** `scripts/release.ts#RELEASE_COMMANDS` (141-157, 291-313);
`scripts/validity-gates.ts#runCollection` (588-709, especially 681-687, 707-708);
`src/farmbench/validity/production-verifiers.ts#createProductionVerifiers`
(125-136, 152); `src/farmbench/validity/gates.ts#evaluateCoverage`
(1098-1129).

**Evidence:** `runCollection` calls `createProductionVerifiers` without
`collectHarnessEvidence`, so `verifyExecutedCoverage` returns `null`. V13 is
always emitted (`gates.ts`, 566-575) and `executedVerified` requires
`executed !== null` with all three coverage booleans (1108-1122). V13 therefore
fails, `#runCollection` returns 1, and `runReleaseWorkflow` stops at the first
non-zero step (291-303), before publish/nightly/reference/golden/smoke. The
trailing `release-evidence` check (304-313) can never see a publishable
collection either.

**Live-caller chain:** `scripts/release.ts#runReleaseWorkflow` ->
`#RELEASE_COMMANDS` -> `bun run validity:gates -- --collect` ->
`scripts/validity-gates.ts#runCollection` ->
`src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` ->
`src/farmbench/validity/gates.ts#evaluateCoverage`.

**Fix:** either collect executed coverage/nightly in `runCollection` (same
input as `publish --collect-harness`), or separate "evidence collection" from
"publication" so a collection that cannot yet pass does not return 1; and make
the release workflow's later steps runnable once collection succeeds.

### PG-03 - Release publish invocation cannot approve

**Where:** `scripts/release.ts#RELEASE_COMMANDS` (158-170);
`src/farmbench/cli.ts#runCli` (275-314, especially 277-292);
`src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` (63-149);
`src/farmbench/validity/gates.ts#isStrictReleaseProfile` (357-361).

**Evidence:** The CLI defaults to `strict` unless `--profile default` is
given. The release command passes only `--evidence` and `--collect-harness`.
No `--board` means `evidenceFromInput` injects `v10 = 0` (publish-gate,
172-183) and V10 fails (small sample). No `--attempts`/`--season-seed` means
`verifyFairness` is null and V1 fails (production-verifiers, 123, 219-238).
The collected evidence file has no `nightly` or `disclosure` section, so V11
and V12 are absent and strict fails (`isStrictReleaseProfile` requires all
thirteen).

**Live-caller chain:** `scripts/release.ts#runReleaseWorkflow` ->
`RELEASE_COMMANDS` -> `src/farmbench/cli.ts#runCli` (`publish`) ->
`src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` ->
`src/farmbench/validity/gates.ts#validityReleaseReport`.

**Fix:** pass `--board`, `--attempts` and `--season-seed` from the season
artifacts; inject the nightly artifact and disclosure evidence into the
evidence file before publish; or run the release publish with
`--profile default` if only mandatory gates are intended.

### PG-05 - V8 can never pass while acceptance blockers are registered

**Where:** `src/farmbench/validity/gates.ts#evaluateCalibration` (1008-1069,
especially 1023-1038); `src/farmbench/validity/calibration.ts#CALIBRATION_ACCEPTANCE_BLOCKERS`
(312-331), `#CALIBRATION_BANDS` (396+, entries at 580, 1025, 1038).

**Evidence:** The three registered blockers cover bands that a complete metric
set must include (V8 requires exactly one metric per band, 1015-1018). Any
metric whose id is in the blocker registry is added to `blocked` (1026-1032)
and to `problems` (1050-1052) regardless of `withinBand` or `waived`. So every
complete V8 evidence set fails. `calibration:report --evidence-out` emits all
bands (`scripts/calibration-report.ts`, 1306-1314).

**Live-caller chain:** `scripts/release.ts#RELEASE_COMMANDS` ->
`bun run calibration:report -- --evidence-out ...` ->
`src/farmbench/validity/evidence.ts#parseCalibrationEvidence` ->
`src/farmbench/validity/gates.ts#evaluateCalibration`.

**Fix:** close the blockers with operator data, or make a registered blocker
fail only when its band is missing or out of band, under a dated and scoped
waiver recorded in the gate evidence. Until then, state that the release gate
is intentionally non-passable.

### PG-06 - Collection V6 evidence and verifier count different probe sets

**Where:** `scripts/validity-gates.ts#runCollection` (654-663);
`src/farmbench/validity/production-verifiers.ts#createProductionVerifiers`
(122, 150); `src/farmbench/validity/exploits.ts#collectExploitSuiteEvidence`
(1153-1173), `#ADVANCED_SYSTEMS_EXPLOIT_CHECK_IDS` (957-963),
`#EXPLOIT_BOT_IDS` (148-167); `src/farmbench/validity/engine-exploits.ts#collectEngineExploitEvidence`
(45-179); `src/farmbench/validity/gates.ts#evaluateExploits` (949-972).

**Evidence:** Collection evidence is 18 static bots + 4 engine probes = 22
(`runCollection` sums `staticExploits` and `engineExploits`). The verifier is
18 static bots + 5 advanced-systems checks = 23. `#evaluateExploits` requires
equal `total`, `passed` and `confirmedScoreBreaking` (958-965), so V6 always
fails in collection.

**Live-caller chain:** `scripts/validity-gates.ts#runCollection` ->
`#collectEngineExploitEvidence` / `createProductionVerifiers` ->
`src/farmbench/validity/gates.ts#evaluateExploits`.

**Fix:** use one probe set for both. Either add engine probes to
`collectExploitSuiteEvidence`, or keep them out of V6 evidence and let V13's
`engineExploitsComplete` (executed coverage) carry them, as
`lat.md/validity-evidence.md#Engine exploit evidence` describes.

### PG-09 - `get_season_manifest` exposes attempt seeds in every phase

**Where:** `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`
(entry 259), `#invokeE2` (1044-1060), phase `'*'` (1322);
`src/farmbench/season/orchestration.ts#AttemptManifest` (70-148, `seed` at 75);
`src/farmbench/season/manifests.ts#SeasonManifestBundle` (12-27).

**Evidence:** The handler reads the manifest JSON and returns it verbatim as
`data.manifest`. `AttemptManifest.seed` is the effective replicate seed, and
`SCORED_ATTEMPT_FIELDS` in `manifests.ts` (29-73) includes it in the sealed
content. The disclosure contract says the effective seed is operator-held
until disclosure (`lat.md/validity-evidence.md#Capabilities and disclosure`;
`src/farmbench/validity/disclosure.ts#assertSeedDisclosure`, 78-100), and
`src/farmbench/runner/results.ts#stripPrivateArtifactFields` removes `seed`
from exported artifacts. The handler also resolves
`loadSettings().dataDir` instead of the session's data directory (1046), so it
may read another season's manifest.

**Live-caller chain:** `src/farmbench/tools/registry.ts#TOOL_REGISTRY` ->
`foundationToolEntries` -> `#invokeE2` -> `seasonManifestPath(loadSettings().dataDir, seasonId)`.

**Fix:** project the bundle through a public view that drops `seed`,
`baseSeed` (or keeps only committed base seeds), `archivePath` and diagnostics;
resolve `dataDir` from the invocation context; make any seed disclosure an
explicit audited opt-in.

---

## Medium

### PG-07 - V5 is self-attested; reference attestation unwired

**Where:** `src/farmbench/validity/gates.ts#evaluateReference` (932-946);
`src/farmbench/validity/reference-sample.ts#resolveReferenceSampleGate`
(143-181), `#collectPartialReferenceEvidence` (183-209);
`src/farmbench/public/ops-validity.ts` (100-109).

**Evidence:** V5 checks `ticks === 1460`, finite NAV and `viable`; there is no
V5 verifier in `ValidityVerifiers` (131-162) and no producer of
`ReferencePolicyEvidence` (175-179). `collectPartialReferenceEvidence` has no
caller outside its module and the public barrel, and
`lat.md/season-workflows.md` (line 61) says its gate is `null`, never a V5
signal.

**Live-caller chain:** `publish-gate.ts#evaluatePublicationGate` -> `gates.ts#validityReleaseReport`
-> `#evaluateValidityGates` (538-541) -> `#evaluateReference`.

**Fix:** add `verifyReference` to `ValidityVerifiers`, implement it from a
scripted seed-1 365-day run plus the committed artifact, fail V5 when absent,
and wire the release to it.

### PG-08 - V12 self-attested; passes with zero artifacts; parity never required

**Where:** `src/farmbench/validity/gates.ts#evaluateDisclosure` (670-710);
`src/farmbench/validity/disclosure.ts#assertSeedDisclosure` (78-100),
`#evaluateDisclosureGate` (177-201); `src/farmbench/validity/production-verifiers.ts`
(139-155).

**Evidence:** The seed and commitment come from the same caller-supplied
evidence; an empty `publicArtifacts` list yields `seedAbsent: true` and
`pass: true`. `assertSeedDisclosureStrict` runs only when the optional
`adapter` argument is passed, and V12 never passes it. No production verifier
supplies `verifyProfileParity`, and `requireProfileParity` is never set.

**Fix:** require a non-empty artifact list, derive the seed from the
operator-held season seed, pass adapter provenance to trigger the strict scan,
and require profile parity on the release path.

### PG-10 - V1 knobs only non-null/equal; stance separability defaults to pass

**Where:** `src/farmbench/validity/gates.ts#evaluateFairness` (727-759,
782-783); `src/farmbench/season/orchestration.ts#AttemptManifest` (70-148);
`src/farmbench/validity/evidence.ts#fairnessRecomputationFromAttempts`
(193-212); `src/farmbench/runner/conduct.ts#buildStanceSeparabilityReport`
(508).

**Evidence:** `startStateHash`, `promptHash`, `rulesHash`, `toolsHash`,
`settingsHash`, `difficulty`, `observability` and `perturbation` are only
compared across evidence models and checked for non-null. The manifest carries
`promptTemplateHash`, `modelSettings`, `conduct`, and `runConfigIdentity`
(rules/catalog/scoring/difficulty/observability/perturbation), but the
recomputation maps only modelKey/seed/inspection/stance. Absent
`stanceSeparability` passes (782-783), and its producer has no release caller.

**Fix:** recompute all fairness facts from the manifest and require them to
equal the evidence; make absent stance separability fail on the release path.

### PG-11 - V10's verifier is the same value as its evidence

**Where:** `src/farmbench/validity/publish-gate.ts` (87-90, 172-183, 186-209);
`src/farmbench/validity/gates.ts#evaluateRankedSample` (625-642).

**Evidence:** The board count is read once and used both as `v10.rankedAttemptCount`
(when the file does not supply one) and as `verifyRankedAttemptCount`. The gate
compares the value with itself. `{"entries":[{"runCount":5}]}` passes with no
runs behind it.

**Fix:** verify the board against persisted run result records (count rankable
runs per model), not against the same JSON.

### PG-12 - `validityReleaseReport` can be publishable without V10-V12

**Where:** `src/farmbench/validity/gates.ts#evaluateValidityGates` (576-602),
`#validityReleaseReport` (609-618); `src/farmbench/validity/publish-gate.ts`
(63-68, 94-102); `lat.md/design-decisions.md` (line 63).

**Evidence:** Conditional gates are omitted when their evidence is absent, so
`publishable` is true over only V1-V9/V13. `evaluatePublicationGate`'s own
`profile` default is `'default'`; only the CLI passes strict. The ops barrel
exports `validityReleaseReport` but not `evaluatePublicationGate`
(`src/farmbench/public/ops-validity.ts`, 85-95), and the dashboard trusts a
supplied report's `publishable`
(`src/_elysia/app/src/validity-summary.ts#buildValidityRelease`, 575-600).

**Fix:** reserve `publishable` for the strict publication gate (or rename the
report field), and export the publication gate from the ops barrel.

### PG-13 - `validity:gates --self-check` can never pass

**Where:** `scripts/validity-gates.ts#runSelfCheck` (335-431, decision at
425-430), `#main` (109-116).

**Evidence:** Self-check assembles only V6/V7/V9/V13 evidence and requires
`release.publishable`; V1-V5 and V8 are missing, so it always fails and exits 1
even when every harness is green.

**Fix:** report harness results separately from the release decision, or
supply the missing evidence.

### PG-14 - Gate enumeration duplicated; never iterated from one source

**Where:** `src/farmbench/validity/gates.ts#ValidityGateId` (25-38),
`#GATE_NAMES` (308-322), `#MANDATORY_GATE_IDS` (325-336),
`#STRICT_RELEASE_GATE_IDS` (340-354), `#evaluateValidityGates` (478-603);
`src/_elysia/app/src/validity-summary.ts#GATE_LABELS` (77-94),
`#RELEASE_GATE_IDS` (94).

**Evidence:** Five hand-maintained views of the same set; only `GATE_NAMES` is
compiler-exhaustive. A new id can be omitted from the mandatory/strict arrays,
from the emission branches, and from the dashboard without a type error.

**Fix:** one `GATE_IDS` tuple plus derived sets and a compiler-checked
exhaustiveness test; import the published ids in the dashboard.

### PG-15 - Seed-strict leaderboard writer has no live caller

**Where:** `src/farmbench/runner/results.ts#writeLeaderboardStrict`
(1557-1597), `#commitPublicationSeedsStrict` (1542-1554);
`src/farmbench/validity/disclosure.ts` (24-27);
`src/farmbench/season/cli.ts` (319);
`src/farmbench/cli/commands/leaderboard.ts` (67).

**Evidence:** The strict writer is re-exported but only called from its own
module chain; both live publication sites call the weaker
`writeLeaderboard`.

**Fix:** route publication through the strict writer, or fold its checks into
`writeLeaderboard` and delete it.

### PG-16 - `season evidence` is a dead-end record

**Where:** `src/farmbench/season/cli.ts#runSeasonEvidenceCli` (434-481);
`src/farmbench/season/reports.ts#collectSeasonEvidence` (504-527),
`#seasonValidityEvidencePass` (569-589).

**Evidence:** It collects V3/V6/V7-shaped evidence, prints it and exits with
`pass`; it writes no artifact and nothing consumes it for publication.

**Fix:** emit a `ValidityEvidence` fragment and feed it to the release, or
remove the command.

### PG-17 - Authority liveness is advisory and incomplete

**Where:** `src/farmbench/validity/capabilities.ts#capabilityEnforcementReport`
(329-378), `#authorityLivenessGate` (169-181);
`src/farmbench/validity/authority-map.ts#AUTHORITY_ENTRIES` (21-144),
`#assertAuthorityMapCoverage` (205-253);
`src/farmbench/validity/publish-gate.ts` (98-102, 115-116, 133-135).

**Evidence:** `authorityLiveness` never enters `allowed`. The registry is a
hand-curated 15-entry list whose coverage assertion only checks non-emptiness
and internal consistency; it does not include the unwired validity helpers
found here (`collectPartialReferenceEvidence`, `writeLeaderboardStrict`,
`authorityLivenessSummary`).

**Fix:** derive candidates from the public barrels and require an entry for
every exported helper; record the unwired ones.

### PG-19 - V11 `baselinePass` is not the operator baseline gate

**Where:** `src/farmbench/validity/gates.ts#evaluateNightly` (644-668);
`src/farmbench/validity/evidence.ts#collectVerifiedNightlyEvidence` (277-292);
`src/farmbench/validity/baselines.ts#evaluateBaselineReleaseGate` (210-237),
`#evaluateRecomputedBaselineReleaseGate` (245-291);
`scripts/validity-gates.ts` (406-408, 632-653).

**Evidence:** V11's `baselinePass` is computed from the nightly report's own
counts and failures, not from the operator baseline gate, which is evaluated
separately and only affects a script exit code. `lat.md/validity.md` line 17
describes V11 as failing on "a failing baseline gate".

**Fix:** feed the recomputed baseline result into V11 evidence (or add a gate
for it) and correct the doc if the nightly count check was meant.

### PG-26 - No in-band orientation

**Where:** `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (no validity tool);
`src/farmbench/tools/registry/foundation.ts#runConfigReport` (903-912);
`src/farmbench/engine/observe.ts#buildObservation` (4013);
`src/_elysia/app/src/validity-summary.ts#buildReleaseGates` (544-570,
dashboard-only).

**Evidence:** No tool, observation field or agent-readable artifact lists V1-V13,
which gates require verifiers, or whether the current run is rankable. The only
gate ladder is in the dashboard.

**Fix:** register a read-only `get_validity_status` tool and add a compact
validity block to the observation.

---

## Low

### PG-18 - `evaluateNightly` does not enforce published minimums

**Where:** `src/farmbench/validity/gates.ts#evaluateNightly` (644-668);
`src/farmbench/validity/nightly-harness.ts#runReleaseNightlyHarness` (359-382),
`#nightlyEvidenceFrom` (384-411).

**Evidence:** The gate accepts `examples > 0` and `driverSamples > 0`; only
`runReleaseNightlyHarness` enforces 20,000/2. A caller-injected harness can pass
V11 with a smoke sample.

**Fix:** compare with `NIGHTLY_EXAMPLE_COUNT`/`NIGHTLY_DRIVER_SAMPLES` in the
gate too.

### PG-20 - Publish refusal exits 2

**Where:** `src/farmbench/cli.ts` (287-292);
`lat.md/cli-and-operations.md` (line 7).

**Evidence:** A refused publish returns 2, documented as "bad arguments or
unknown command", while a validity failure is documented as 1.

**Fix:** return 1 for a refused publish.

### PG-21 - Gates and verifiers evaluated more than once per decision

**Where:** `src/farmbench/validity/publish-gate.ts` (91-93);
`src/farmbench/validity/evidence.ts#validityEvidenceComplete` (417-426);
`src/farmbench/validity/gates.ts` (485-488, 644-668, 1098-1129).

**Evidence:** `validityReleaseReport` is called twice (report and
completeness), and `verifyNightly`/`verifyExecutedCoverage` are each invoked
twice per evaluation. Cached production closures hide the cost today; a live
harness would run multiple times.

**Fix:** evaluate once and share the report; memoize verifier results per
evaluation.

### PG-22 - Nested flat evidence keys silently dropped

**Where:** `src/farmbench/validity/evidence.ts#normalizeEvidenceInput`
(296-394); `src/farmbench/validity/publish-gate.ts` (172-183).

**Evidence:** Flat keys are read only from `root`; `{evidence:{rankedAttemptCount:5}}`
loses the value and V10 falls back to 0.

**Fix:** read flat keys from the nested object too (root wins), or reject mixed
nesting.

### PG-23 - Release refuses the audited checkout (dirty tree)

**Where:** `scripts/release.ts#readRevision` (394-409).

**Evidence:** It throws unless `git status --porcelain` is empty; the audited
checkout has many modified/deleted files.

**Fix:** run releases from a clean worktree and name the dirty paths in the
error.

### PG-24 - Publish decision not persisted

**Where:** `src/farmbench/cli.ts` (294-306); `scripts/release.ts#writeReleaseJson`
(469-526); `src/_elysia/app/src/validity-summary.ts` (70-74, 544-600).

**Evidence:** `farmbench publish` has no `--out`; `dist/release.json` records the
collection report, not the publish decision; the dashboard ladder has no stored
report and renders every gate "not-evaluated".

**Fix:** add `--out` and persist the full `PublicationGateResult` beside the
season report.

### PG-25 - "V6" names two different things

**Where:** `src/farmbench/validity/gates.ts#GATE_NAMES` (V6 = exploit
resistance); `src/farmbench/tools/input-schema-fallbacks.ts#V6_HANDLER_ARG_KEYS`
(1129); `src/farmbench/engine/observe.ts#v6ObservationViews`;
`lat.md/scoring.md` line 87.

**Evidence:** The validity gate V6 and the v6 tool-schema/observation version
share a name, making "check V6" ambiguous.

**Fix:** namespace gate ids (`validity:V6`) or rename the schema/observation
version.

### PG-27 - Validity is profitability-blind; the reference year is a loss

**Where:** `src/farmbench/validity/gates.ts#evaluateReference` (932-946);
`docs/reference/scripted-year-baseline.json` (seed-1 attempt).

**Evidence:** V5 checks only the 1,460-tick horizon, a finite NAV and
`viable`; no gate reads the `profitable` flag or profit cents. The committed
seed-1 365-day scripted attempt is `completed`, `profitable: false`, profit
-23,045,970 cents (opening NAV 35,110,638, terminal 12,064,668). An agent told
to run the farm for a year and turn a profit has no validity signal for it.

**Live-caller chain:** `src/farmbench/season/cli.ts#runSeasonCli` ->
`src/farmbench/runner/results.ts#buildLeaderboard` ->
`src/farmbench/validity/gates.ts#evaluateReference`.

**Fix:** if profitability should matter, add it as an explicit scored signal or
gate input; otherwise document that validity is profitability-blind.
