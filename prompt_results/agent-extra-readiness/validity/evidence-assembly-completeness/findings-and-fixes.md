# Findings and fixes - evidence assembly completeness

Audit lens: an evidence bundle is complete only when every section is present and the
release paths honor that completeness. Severity is ranked by whether the defect blocks a
real release/collection path (Critical), silently weakens a gate (High), makes the
observable policy wrong or ambiguous (Medium), or is a documentation/API wart (Low).
Info entries record verified non-defects.

Method: static-only. Per operator constraints no tests, benchmark suites or season
simulations were run; every finding cites a file/symbol pair and its live-caller chain.

---

## Critical

### C1. `validity:gates --collect` can never exit 0: V6 evidence and V6 verifier are different suites

- **Where:** `scripts/validity-gates.ts#runCollection` (validity-gates.ts:654-676) and
  `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers`
  (production-verifiers.ts:122, 150).
- **Caller chain:** `package.json` script `release` → `scripts/release.ts#runReleaseWorkflow`
  (RELEASE_COMMANDS loop, release.ts:291-302) → step `validity-gates` (release.ts:140-157) →
  `scripts/validity-gates.ts#main` `--collect` branch (validity-gates.ts:120-122) →
  `#runCollection` → `collectAutomatedValidityEvidence` (validity-gates.ts:666-676) →
  `validityReleaseReport` (validity-gates.ts:684) → `evaluateValidityGates` →
  `evaluateExploits` (gates.ts:542-547, 948-972).
- **What happens:** `runCollection` builds the V6 section as
  `staticExploits + engineExploits` (validity-gates.ts:654-663). The production verifier
  recomputes V6 from `collectExploitSuiteEvidence()` alone (production-verifiers.ts:122).
  `evaluateExploits` requires `recomputed.total === suite.total` (gates.ts:958-965), and
  `collectEngineExploitEvidence` always yields four probes (engine-exploits.ts:174-180), so
  the comparison is off by four and V6 fails with `recomputed=mismatch` on every run.
- **Why it is Critical:** the documented assembly path (`lat.md/validity-evidence.md`
  § *Automated evidence assembly*) can never produce a publishable artifact, so the
  release step that feeds publication is a guaranteed failure.
- **Fix:** either (a) keep the combined V6 evidence and make the verifier use the same
  composition (`collectExploitSuiteEvidence()` plus `collectEngineExploitEvidence()` in
  `createProductionVerifiers`), or (b) stop folding engine probes into `exploits` in
  `runCollection` and expose them only as coverage evidence (they are already
  `engineExploitsComplete` in `collectExecutedCoverageEvidence`, evidence.ts:244-275).
  Option (b) matches the documented V6 meaning ("static arithmetic suite") and V13's
  executed-coverage split.

### C2. `validity:gates --collect` can never exit 0: V13 requires executed coverage that the collection path never collects

- **Where:** `scripts/validity-gates.ts#runCollection` (validity-gates.ts:681-683),
  `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers`
  (production-verifiers.ts:125-136, 152), `src/farmbench/validity/gates.ts#evaluateCoverage`
  (gates.ts:1098-1129).
- **Caller chain:** same release chain as C1 → `runCollection` → `createProductionVerifiers`
  (no `collectHarnessEvidence` option is passed) → `verifyExecutedCoverage: () =>
  executedCoverage` returns `null` → `evaluateCoverage` sets `executedVerified = false`
  (gates.ts:1108-1122) → V13 fails.
- **What happens:** `runCollection` supplies static V13 evidence through
  `collectAutomatedValidityEvidence` (evidence.ts:496), but `evaluateCoverage` also demands
  `executed !== null` whenever a `verifyExecutedCoverage` hook is present. The hook is
  always present in production verifiers, and `collectHarnessEvidence` defaults to false
  (production-verifiers.ts:125-130), so V13 is unconditionally red in `--collect`.
- **Why it is Critical:** same as C1 - no `--collect` invocation can exit 0 regardless of
  the supplied base, archives or calibration.
- **Fix:** pass `collectHarnessEvidence: true` in `runCollection`, or inject an executable
  coverage collector through `ProductionHarnessCollectors`; alternatively, do not install
  `verifyExecutedCoverage` when the harness is not collected and let V13 fail closed only
  on the static verifier (but then the collection could pass while publish, which does
  collect harness evidence, fails - so the first fix is the honest one).

### C3. Release consumes `dist/validity-evidence-input.json` but nothing in the repository produces it

- **Where:** `scripts/release.ts#RELEASE_COMMANDS` (release.ts:140-157, path constant at
  release.ts:17), `scripts/validity-gates.ts#runCollection` base read
  (validity-gates.ts:594-610).
- **Caller chain:** `bun run release` → `runReleaseWorkflow` → step `validity-gates` →
  `main --collect --base dist/validity-evidence-input.json` → `runCollection` →
  `Bun.file(basePath).text()` throws when the file is absent → returns 1
  (validity-gates.ts:598-609) → `runReleaseWorkflow` records `blockedBy = 'validity-gates'`
  (release.ts:291-302).
- **What happens:** a repository-wide search finds `VALIDITY_EVIDENCE_INPUT` only at
  release.ts:17. No script, package script or checked-in artifact writes the file, and
  `dist/` is not committed. On a clean checkout the release fails at the first validity
  step with a generic "Unable to read base validity evidence" error.
- **Why it is Critical:** the release path cannot run its own evidence step; there is no
  producer and no preflight that explains or creates the input.
- **Fix:** add a producer (for example a `scripts/validity-base.ts` that maps a finished
  season's `farmbench season evidence` output plus calibration evidence into the V-section
  shape and writes `dist/validity-evidence-input.json`), or make `--base` optional in
  `runCollection` and treat `{}` as the base. Also add a preflight in
  `runReleaseWorkflow` that names the missing input before invoking the step.

### C4. The release publication step can never pass: strict profile needs V10 and V12, and neither can exist on that path

- **Where:** `scripts/release.ts#RELEASE_COMMANDS` publish step (release.ts:158-170),
  `src/farmbench/cli.ts#runCli` validity/publish route (cli.ts:275-314, profile default at
  cli.ts:277-280), `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate`
  (publish-gate.ts:93-102, 172-183), `src/farmbench/validity/gates.ts#evaluateRankedSample`
  (gates.ts:625-641) and `#evaluateDisclosure` (gates.ts:590-601, 670-710).
- **Caller chain:** `runReleaseWorkflow` → step `validity-publish` → `farmbench publish
  --evidence dist/validity-evidence.json --collect-harness` → `runCli` →
  `evaluatePublicationGate(args, env, 'strict')` → `validityReleaseReport` and
  `validityEvidenceComplete`.
- **What happens:**
  1. V10: `evidenceFromInput` always injects `v10` with `rankedAttemptCount ?? 0`
     (publish-gate.ts:172-183); the only V10 verifier is `--board`
     (publish-gate.ts:87-90, 186-191), and the release command passes no `--board`, so
     `evaluateRankedSample` always fails.
  2. V12: `evaluateDisclosure` is only emitted when `evidence.disclosure` exists
     (gates.ts:590-601). No release command produces disclosure evidence;
     `buildSeedDisclosure` has no production caller (disclosure.ts:135-150), and the
     `--base` merge cannot carry `v12`/`disclosure` (validity-gates.ts:435-509).
  3. V8 is also permanently red in this tree: the three open
     `CALIBRATION_ACCEPTANCE_BLOCKERS` (calibration.ts:312-331) are failed by
     `evaluateCalibration` (gates.ts:1023-1032).
- **Why it is Critical:** even after C1-C3 are fixed, the publish step cannot pass. Strict
  is the CLI default and the release command cannot opt out.
- **Fix:** add `--board` (and a board artifact) to the release publish command or drop the
  unconditional V10 injection for the default-equivalent path; add a disclosure evidence
  producer (or make V12 optional under strict with an explicit reason); resolve the three
  calibration blockers before expecting a green release.

---

## High

### H1. Collection and publication use two different completeness policies

- **Where:** `scripts/validity-gates.ts#runCollection` (validity-gates.ts:686-687) vs
  `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate`
  (publish-gate.ts:93-102).
- **Caller chain:** `runReleaseWorkflow` → `validity-gates --collect` (`publishable =
  report.publishable && verifiersSatisfied && performanceParity.pass`) and later
  `farmbench publish` (`validityEvidenceComplete` plus `isStrictReleaseProfile`). The
  release's final check trusts only `validityCollection.publishable` (release.ts:304-313).
- **What happens:** `runCollection` never calls `validityEvidenceComplete` and never applies
  a publication profile. The collection artifact can therefore report `publishable: true`
  for a bundle that `evaluatePublicationGate` refuses (for example a bundle without
  V10-V12 under strict), and the release record reads the weaker verdict. The two
  implementations can drift independently because they are separate code.
- **Fix:** have `runCollection` call `evaluatePublicationGate`-equivalent logic (or the
  shared `validityEvidenceComplete` + `isStrictReleaseProfile` pair) with the same
  verifiers and profile, and make `publishable` one field with one definition. Add a unit
  test that collection and publication agree on the same evidence fixture.

### H2. `--base` can satisfy V2, V4, V5 and V8 with no independent recomputation at all

- **Where:** `scripts/validity-gates.ts#normalizeEvidenceBase` (validity-gates.ts:435-509)
  → `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence`
  (evidence.ts:458-506) → `buildValidityEvidence` (evidence.ts:134-155) →
  `evaluateValidityGates` (gates.ts:522-559).
- **Caller chain:** `--collect --base base.json` → `runCollection` → `collectAutomatedValidityEvidence({...base.input})`
  → `buildValidityEvidence` → `validityReleaseReport` → `evaluateOutcomes`,
  `evaluateGolden`, `evaluateReference`, `evaluateCalibration`.
- **What happens:** `ValidityVerifiers` (gates.ts:131-162) has no hook for V2, V4, V5 or V8,
  and `productionVerifiersSatisfied` (production-verifiers.ts:218-300) does not inspect
  them. A base file containing `v2: {outcomes: [...]}`, `v4: {openingNav: true, ...}`,
  `v5: {ticks: 1460, navCents: 1, viable: true}` and a full `v8.metrics` list is accepted on
  shape alone. The same is true of an evidence file fed directly to `farmbench publish`:
  `normalizeEvidenceInput` accepts those sections too (evidence.ts:352-365). V5 in
  particular is the only gate that pins the 365-day horizon, and it is satisfied by three
  self-declared scalars.
- **Fix:** add verifier hooks and production implementations for V2 (manifest outcome
  cross-check), V4 (golden fixture run), V5 (reference policy run against the committed
  reference artifact) and V8 (calibration report provenance/hash), and make
  `productionVerifiersSatisfied` fail when a supplied section has no verified counterpart.
  Until then, label these sections `operator-attested` in the collection artifact and do
  not let them alone turn `publishable` true.

### H3. V5 has no producer and `viable` has no definition; the documented reference-sample helper is unwired

- **Where:** `src/farmbench/validity/gates.ts#ReferencePolicyEvidence` (gates.ts:174-179),
  `src/farmbench/validity/reference-sample.ts#collectPartialReferenceEvidence`
  (reference-sample.ts:183-254), `scripts/reference-year.ts` (reference-year.ts:71-74).
- **Caller chain:** `collectPartialReferenceEvidence` is re-exported by
  `src/farmbench/public/ops-validity.ts` (ops-validity.ts:106) but has no caller anywhere
  outside that re-export; `resolveReferenceSampleGate` is called only from it
  (reference-sample.ts:143, 242). The reference-year script writes
  `docs/reference/scripted-year-baseline.json`, which is read by
  `scripts/reference-year-common.ts#readReferenceArtifact` and dashboard code, never mapped
  to `ReferencePolicyEvidence`.
- **What happens:** `viable` appears only in gates.ts (178, 941, 944); no code computes it
  from a season, and the committed reference year is unprofitable
  (`lat.md/validity-evidence.md` § *Baselines* records all three seeds negative), so
  "viable" is not even defined against the only reference artifact. The partial
  attestation deliberately carries `gate: null` and `complete: false`
  (reference-sample.ts:235-253), so even if called it cannot feed V5.
- **Fix:** either wire `collectPartialReferenceEvidence` into an operator command that
  produces a labelled *partial* V5 report (and keep it non-gating), or add a full V5
  producer that reruns the reference policy and derives `{ticks, navCents, viable}` from a
  named definition of viability. Document the definition of `viable` beside
  `ReferencePolicyEvidence`.

### H4. V1 is unsatisfiable through `scripts/validity-gates.ts` even with a perfect base

- **Where:** `scripts/validity-gates.ts#normalizeEvidenceBase` (validity-gates.ts:484-495)
  and `#productionInputFromArgs` (validity-gates.ts:512-533);
  `src/farmbench/validity/gates.ts#evaluateFairness` (gates.ts:760-828).
- **Caller chain:** `--collect --base base.json --season-seed S` → `runCollection` →
  `normalizeEvidenceBase` (drops `committedRulesHash`/`committedScoringHash` from `v1`) →
  `collectAutomatedValidityEvidence` → `buildValidityEvidence` → `validityReleaseReport`
  with `createProductionVerifiers(productionInputFromArgs(args))` → `evaluateFairness`.
- **What happens:** `evaluateFairness` requires `rulesBound` and `scoringBound`, i.e. the
  evidence must carry `committedRulesHash`/`committedScoringHash` and the verifiers must
  return matching values. The base merge copies only `committedSeedSetHash` and `models`;
  flat `committedRulesHash`/`committedScoringHash` keys are rejected as unsupported
  (validity-gates.ts:472-479). On top of that, `productionInputFromArgs` parses no
  `--rules-hash` and no `--attempts`, so `recomputeCommittedRulesHash` returns null and
  `verifyFairness` has no attempts. V1 therefore cannot pass in either script path.
- **Fix:** carry `committedRulesHash`/`committedScoringHash` through the v1 merge, add
  `--rules-hash` and `--attempts` to `--collect` (reusing
  `publish-gate.ts#fairnessAttemptsFromManifest`), and pass them to
  `createProductionVerifiers`.

### H5. A `--base` V9 section bypasses the secret/public-payload scan on the collection path

- **Where:** `scripts/validity-gates.ts#runCollection` (validity-gates.ts:664-678),
  `#productionInputFromArgs` (validity-gates.ts:512-533),
  `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence`
  (evidence.ts:497-504), `src/farmbench/validity/production-verifiers.ts`
  (production-verifiers.ts:112-119), `src/farmbench/validity/gates.ts#evaluateSecurity`
  (gates.ts:1072-1095).
- **Caller chain:** `--collect --base {v9: clean} --secret S --public-payload P` →
  `runCollection` → `collectAutomatedValidityEvidence` uses `base.security ?? live`
  (the live scan with `P`/`S` is skipped) → verifier `capabilityEnforcementReport` is built
  without `secrets`/`publicPayloads` because `productionInputFromArgs` does not parse them
  → `evaluateSecurity` accepts the recomputed report as clean.
- **What happens:** the operator-supplied payload containing a real secret is never
  scanned when a V9 section is supplied. The publish gate's `verifierInputFromArgs`
  (publish-gate.ts:212-260) does parse `--secret`/`--public-payload`, so the two paths
  disagree about what V9 verifies.
- **Fix:** pass `secrets`/`publicPayloads` into `createProductionVerifiers` from
  `productionInputFromArgs` (or reuse the publish-gate parser), and always compute the live
  V9 scan in collection instead of preferring `base.security`.

---

## Medium

### M1. `missingEvidenceSections` is artifact-only and never names absent V10-V12

- **Where:** `src/farmbench/validity/evidence.ts#missingEvidenceSections`
  (evidence.ts:429-436), consumed only at `scripts/validity-gates.ts#runCollection`
  (validity-gates.ts:699); exit code derived from `publishable` (validity-gates.ts:708).
- **Caller chain:** `runCollection` → `missing: missingEvidenceSections(evidence, production.verifiers)`
  → `output.missing` (written to JSON/stdout), never read by `publishable` or the exit code.
- **What happens:** the field lists failing *evaluated* gates, so it does report absent
  mandatory sections (V1-V9/V13 are always evaluated) but it cannot report V10, V11 or V12
  because `evaluateValidityGates` omits them when absent (gates.ts:576-601). The artifact
  therefore under-reports relative to the strict publication policy, and nothing consumes
  the list as a decision input.
- **Fix:** compute the report as the union of failing results and
  `missingMandatoryGateIds(presentGateIds)` (plus `STRICT_RELEASE_GATE_IDS` when the strict
  profile applies), and make `publishable` require `missing.length === 0`. Surface the
  same list in the nonzero-exit message.

### M2. `--base` rejects v11/v12/v13 and silently drops v8 blockers and non-gate sections

- **Where:** `scripts/validity-gates.ts#normalizeEvidenceBase` (validity-gates.ts:444-479,
  502-504) vs `src/farmbench/validity/evidence.ts#normalizeEvidenceInput`
  (evidence.ts:296-394).
- **Caller chain:** `runCollection` → `normalizeEvidenceBase` → `collectAutomatedValidityEvidence`.
- **What happens:** `sectionIds` admits only `v1`-`v10` (validity-gates.ts:460-471), while
  `normalizeEvidenceInput` maps `v11` to nightly and `v12` to disclosure
  (evidence.ts:371-376) and handles `v13` (evidence.ts:367). A normal `--collect --out`
  artifact always contains `v13` (evidence.ts:496), so feeding a previous collection's
  `evidence` object back through `--base` throws `unsupported key in --base evidence: v13`
  - the artifact is not round-trippable. `v8.blockers` is dropped because only
  `sections.v8.metrics` is copied (validity-gates.ts:502-504), unlike
  `normalizeEvidenceInput` (evidence.ts:358-365). Architecture/authority/portable-seal
  fields are likewise rejected.
- **Fix:** make `normalizeEvidenceBase` delegate to `normalizeEvidenceInput` (one parser,
  one whitelist), then keep only the operator-supplied sections you actually trust.

### M3. A `v10` section in `--base` can only turn an absent gate into a failing one

- **Where:** `scripts/validity-gates.ts#normalizeEvidenceBase` (validity-gates.ts:507) and
  `#runCollection` spread (validity-gates.ts:677);
  `src/farmbench/validity/gates.ts#evaluateRankedSample` (gates.ts:625-641).
- **Caller chain:** `--base {v10: {rankedAttemptCount: 5}}` → `runCollection` → evidence
  carries `v10` → `validityReleaseReport(evidence, production.verifiers)`; the production
  verifiers have no `verifyRankedAttemptCount` (production-verifiers.ts:138-155), so
  `verified` is false and V10 fails. Without the base `v10`, V10 is not evaluated at all.
- **Fix:** either supply the board-derived verifier in `runCollection` (accept
  `--board` there too) or reject `v10` in `--base` with a clear message. Do not let a
  supplied section make the outcome strictly worse without saying so.

### M4. The public `requireAllGates: false` mode is vacuous and can report "complete" while V13 evidence is absent

- **Where:** `src/farmbench/validity/evidence.ts#validityEvidenceComplete`
  (evidence.ts:417-426), exported through `src/farmbench/public/ops-validity.ts`
  (ops-validity.ts:48-55).
- **Caller chain:** library/API callers → `validityEvidenceComplete(evidence, {...,
  requireAllGates: false})` → `report.publishable && report.results.length >= 9`.
- **What happens:** `evaluateValidityGates` always returns at least ten results (V1-V9 plus
  V13, gates.ts:508-575), so `results.length >= 9` is always true. The legacy mode is
  exactly `report.publishable`, and it can be true while `evidence.v13` is absent whenever
  executed coverage lets V13 pass through the verifier (gates.ts:501-507, 1098-1129). A
  caller using the documented legacy switch would treat a bundle with a missing mandatory
  section as complete.
- **Fix:** either remove the option from the public surface and keep it test-only, or make
  the legacy branch require an explicit `legacy: true` marker that `evaluatePublicationGate`
  rejects. At minimum rename it so it cannot be mistaken for completeness.

### M5. Archive evidence collected from `--archive` always fails V3

- **Where:** `src/farmbench/validity/evidence.ts#collectArchiveEvidence`
  (evidence.ts:517-558, default at 551), called by `runCollection`
  (validity-gates.ts:625-631), evaluated by `evaluateArchives` (gates.ts:881-914).
- **Caller chain:** `--collect --archive <runDir>` → `runCollection` →
  `collectArchiveEvidence([{directory}])` → V3 row with
  `reportMatchesSavedScore: false` → `evaluateArchives` fails the row.
- **What happens:** `runCollection` never supplies `requiredRecordsPresent` or
  `reportMatchesSavedScore`; the collector defaults the latter to false. A checksum-valid
  archive therefore still fails V3. Only a handcrafted `--base` v3 row (with a matching
  `--archive-dir`) can pass.
- **Fix:** compare the saved run score with the archived report inside
  `collectArchiveEvidence` (the season already has
  `season/reports.ts#seasonArchiveEvidenceInputs` deriving exactly that flag), or accept
  explicit flags on `--archive`.

### M6. `--profile` means two different things, and `--strict` is never parsed for publication

- **Where:** `scripts/validity-gates.ts#main` (validity-gates.ts:106-108) vs
  `src/farmbench/cli.ts#runCli` (cli.ts:275-286). USAGE advertises `--profile` as the
  performance profile (validity-gates.ts:60-61, 86-88).
- **Caller chain:** `bun run validity:gates -- --collect --profile default` → `main` sees
  `--profile` first and calls `runProfile` (a benchmark run), silently ignoring `--collect`.
  `bun run farmbench -- validity --profile default ...` instead selects the publication
  profile. `--strict` appears in the repo only for replay (cli.ts:155,
  cli/commands/replay.ts:26).
- **What happens:** an operator who follows the publication docs and passes `--profile`
  to the script gets a performance profile instead of an evidence collection, and
  `--strict` is silently ignored.
- **Fix:** rename the script flag (`--performance-profile`) and add an explicit
  `--publish-profile <strict|default>` to `validity-gates.ts`; reject unknown
  `--strict` with a message pointing at `--publish-profile`.

### M7. The publication gate always injects V10, making the documented conditional gate mandatory in the default profile too

- **Where:** `src/farmbench/validity/publish-gate.ts#evidenceFromInput`
  (publish-gate.ts:172-183), `src/farmbench/validity/gates.ts#evaluateValidityGates`
  (gates.ts:576-586) and `#evaluateRankedSample` (gates.ts:625-641).
- **Caller chain:** `farmbench validity|publish` → `evaluatePublicationGate` →
  `evidenceFromInput` → `validityReleaseReport`.
- **What happens:** `lat.md/validity.md` § *Publication gates* (lines 9, 11, 77) says V10
  is emitted only when ranking evidence is supplied and is conditional. `evidenceFromInput`
  unconditionally sets `v10`, defaulting the count to 0, so the default profile also fails
  without `--board`. A bundle with no v10 cannot be evaluated as "not applicable".
- **Fix:** only inject V10 when `--board` or a v10 section is supplied, and keep the
  strict profile's requirement that V10 be present. Update the docs or the code so they
  agree.

### M8. The operator dashboard's completeness view hardcodes "release consults completeness" and is built without a release report; a blocked release persists no evidence artifact

- **Where:** `src/_elysia/app/src/validity-summary.ts#buildEvidenceCompleteness`
  (validity-summary.ts:468-521, `releaseConsults: true` at 514),
  `src/_elysia/app/src/routes/runs.ts#validitySummaryFor` (runs.ts:143-196),
  `scripts/release.ts#writeReleaseJson` (release.ts:453-468).
- **Caller chain:** run report route → `validitySummaryFor` → `buildValiditySummary`
  (no `release` argument) → `buildEvidenceCompleteness(undefined)` → every mandatory id
  shown missing while `wiring.releaseConsults` still says true. `runReleaseWorkflow` →
  `writeReleaseJson` → returns false and writes nothing when the collection is not
  publishable.
- **What happens:** the UI claim is a constant, not a measurement, and the run report can
  never show a real checklist because no release report is attached to a run. When the
  release is blocked, `dist/release.json` is not written, so the blocked gate ids exist
  only in console output - the opposite of an evidence-oriented release.
- **Fix:** attach the release report to the run view (or mark the wiring `unknown` with a
  reason), derive `releaseConsults` from an actual wiring check, and always write a
  blocked release artifact (with `blockedBy` and `missing`) instead of suppressing it.

---

## Low

### L1. The mandatory gate set is not surfaced by the CLI

- **Where:** `src/farmbench/validity/gates.ts#MANDATORY_GATE_IDS` (gates.ts:325-336,
  module-private); `missingMandatoryGateIds` is exported (gates.ts:471-475) and used by
  `src/_elysia/app/src/validity-summary.ts` (validity-summary.ts:477-478) but not by any CLI
  help or command.
- **Caller chain:** none in the CLI; the web summary is the only consumer.
- **Fix:** print the mandatory ids in `scripts/validity-gates.ts` USAGE or add a
  `--list-gates` mode that reports mandatory, conditional and strict sets.

### L2. Doc drift: the automated collector also fills V13, not just V6/V7/V9

- **Where:** `lat.md/validity-evidence.md` § *Automated evidence assembly* (line 94) says
  the collector auto-fills V6/V7/V9; `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence`
  (evidence.ts:490-505) also fills `coverage` (V13) and `runtimeReprobe`.
- **Caller chain:** `runCollection`/`--self-check` → `collectAutomatedValidityEvidence`.
- **Fix:** update the doc sentence to name V13 and runtime reprobe, or stop collecting
  them there if that is not intended.

### L3. Published helpers with no production caller

- **Where and callers:**
  - `src/farmbench/validity/baselines.ts#compareBaselines` (baselines.ts:74) - no caller
    outside its own module (`heuristicBeatsBaseline` is called at baselines.ts:85).
  - `src/farmbench/validity/counterfactual.ts#labelCounterfactualExperiment`
    (counterfactual.ts:128) and `#assertArchiveUnchanged` (counterfactual.ts:171) - only
    tests call them (`tests/unit/validity/scoring-validity.test.ts`,
    `tests/unit/validity/recompute.test.ts`).
- **What happens:** each is exported and documented as part of the evidence pipeline but
  never runs in a release/collection path.
- **Fix:** delete them, fold them into a live caller (for example a counterfactual replay
  command), or mark them explicitly as library-only in the docs.

### L4. The release runs calibration before validity, so the evidence step is unreachable while calibration is red

- **Where:** `scripts/release.ts#RELEASE_COMMANDS` (release.ts:129-157) and
  `scripts/calibration-report.ts#runCalibrationReport` (calibration-report.ts:1442-1447).
- **Caller chain:** `runReleaseWorkflow` → calibration-report step → `runCalibrationReport`
  returns 1 when `release.ok` is false → `runReleaseWorkflow` breaks
  (release.ts:291-302), never reaching `validity-gates`.
- **What happens:** `lat.md/validity.md` § *Calibration and performance* documents the
  three open acceptance blockers, so the calibration step is expected to be red. That is
  intended for release safety, but it means the evidence assembly and publication wiring
  are never exercised by the release in the current tree - defects in them stay invisible
  until calibration is closed.
- **Fix:** pass `--report-only` in the release step if the calibration blockers are
  tracked separately, or add a separate non-blocking evidence dry-run step so the
  validity wiring is observable while calibration is red.

---

## Info (verified non-defects)

### I1. Assembly preserves absence and missing mandatory gates fail closed

`src/farmbench/validity/evidence.ts#buildValidityEvidence` (evidence.ts:116-185) emits a
section only when its input is supplied; `src/farmbench/validity/gates.ts#evaluateValidityGates`
(gates.ts:508-575) renders an absent V1-V9/V13 as `missing()` with `pass: false`
(gates.ts:1139-1142). A partial bundle cannot silently pass those gates.

### I2. The gate layer keeps V10-V12 conditional

`evaluateValidityGates` appends V10, V11 and V12 only when their sections exist
(gates.ts:576-601), matching `lat.md/validity.md` § *Publication gates*. The divergence is
only in the publication CLI's V10 injection (M7).

### I3. The suspected `--base` substitution for the live V7 dominance sweep is closed on the release paths

`src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` supplies
`verifyDominance: () => dominance` from `collectDominanceEvidence(4)`
(production-verifiers.ts:124, 154), and `evaluateDominance` requires the supplied section to
equal the recomputed sweep (gates.ts:981-999). A `--base` V7 that disagrees fails. Library
callers that pass no verifiers still get a self-attested V7, because
`gates.ts#ValidityVerifiers.verifyDominance` is optional.

### I4. An incomplete bundle is observable: nonzero exit and a written artifact

`scripts/validity-gates.ts#runCollection` writes the `--out` artifact before returning 1
(validity-gates.ts:688-708), and `farmbench publish` refuses with a reason naming the
failing gate ids (publish-gate.ts:103-114, cli.ts:287-293). The block is not advisory; only
the `missing`/`coveragePass` fields are.
