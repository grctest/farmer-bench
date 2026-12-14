# Core plan 13 - Validity gates, release evidence and scoring policy

> **Bundle:** digest C26 - 17 validity audits (publication gate, calibration registry, fairness pinning, baselines, performance, nightly, errata, rankability, scoring hash, catalog provenance, seed disclosure, reference year).
> **Evidence:** 115 findings - C0 H21 M44 L37 I13. Source-verified; runtime never re-probed.
> **Read with:** `core_proposals/08-observation-and-facade.md`, plans 14 (integrity), 19 (testing), 12 (fairness knobs).
> **CORE_BACKLOG modules in scope:** scoring, facade, observe, market-prices-premiums, weather, grading-tables, catalog-entities, compliance-system, storage-logistics, sensor-content.

## 1. Why this bundle

This is the "can we trust a published run" layer. The audits find that several
mandatory gates accept **hand-authored evidence**, that the release `--collect`
path is red by construction for V1/V3/V6, and that calibration verdicts do not
constrain publication. In other words, the evidence pipeline can approve a run
that the engine-level gates would reject. These are high-leverage fixes: one
verifier per mandatory gate closes a family of findings.

## 2. Evidence base

| Slice | Audits | Severity | Richest |
|---|---|---|---|
| Validity/release | 17 | H21 M44 L37 I13 | all 17 share the gate/verifier architecture; publication-gate has the most cross-references |

Duplicated findings: `FK-09 = PG-09`, `CW-07 = CR-04`, `PB-M3` overlaps `RP-M2`, `PG-05 = EAC-L2`.

## 3. Shared root causes

1. **Hand-authored evidence is never independently recomputed.**
2. **Release `--collect` and `farmbench publish` evaluate different gate sets.**
3. **Metrics that cannot change a decision.**
4. **Committed constants and artifacts drift from the engine.**
5. **Policy/register identity does not cover the policy.**
6. **Conditional wiring lets omitted evidence remove a check.**

## 4. Work packages

### WP-V01 Mandatory gates must recompute from the run and fail closed (P0)
- **Problem:** Gate evaluators trust numbers carried in evidence JSON while verifiers are optional or recompute something else, so fairness hashes, V5 viability/NAV, V6/V7/V10/V11 totals and the seed-set commitment can be asserted by the evidence author.
- **Evidence:** `validity/reference-year-honesty#RY-01`, `fairness-knob-pinning#FK-01`, `release-publication-seam#H-2`, `publication-gate#PG-07`.
- **Files:** `validity/gates.ts#evaluateFairness`, `#evaluateReference`, `#evaluateExploits`, `#evaluateNightly`, `#evaluateRankedSample`, `validity/production-verifiers.ts#createProductionVerifiers`, `validity/evidence.ts#buildValidityEvidence`, `validity/exploits.ts#assertExploitBotCoverage`.
- **Change:** Require a verifier for every mandatory gate that recomputes from the run/manifest (fairness hashes from `AttemptManifest`, reference policy from `computeReferenceAttempts`, dominance from `collectDominanceEvidence(4)`, rankable rows from run outcomes, executed exploit/metamorphic coverage in preflight); fail closed when a verifier is missing.
- **Acceptance:** a season with one changed inspection probability fails V1 without a hand edit; an unchanged green season still passes every mandatory gate.

### WP-V02 Make the release collection path green by construction (P0)
- **Problem:** The `--collect` path feeds evidence the production verifier cannot match: engine exploit probes are added to V6 totals but not recomputed, the rules hash is dropped by the base normalizer, and no `--archive-dir` mapping reaches V3's verifier - so V1, V3 and V6 always fail on release.
- **Evidence:** `publication-gate#PG-01`..`#PG-03`.
- **Files:** `scripts/validity-gates.ts#runCollection`, `#normalizeEvidenceBase`, `#productionInputFromArgs`, `scripts/release.ts#RELEASE_COMMANDS`, `validity/production-verifiers.ts#createProductionVerifiers`.
- **Change:** Align verifier and collector (recompute engine probes or keep them in an additive field), preserve `committedRulesHash`/`committedScoringHash` in `normalizeEvidenceBase`, derive archive directories from collected `--archive` entries.
- **Acceptance:** `validity:gates --collect` on a green season exits 0; a mismatched engine probe or tampered rules hash still fails.

### WP-V03 Calibration verdicts must constrain publication (P1)
- **Problem:** V8 consumes per-metric `withinBand`/`waived` booleans and the publication gate surfaces `calibrationBlockers` without consulting them, so the registry gate, acceptance gate and deliberately red blocker bands can fail while publication is allowed; a partial metric list passes.
- **Evidence:** `calibration-registry-gate#CR-01`, `calibration-waiver-scope#CW-01`, `#CW-05`, `publication-gate#PG-04`.
- **Files:** `validity/gates.ts#evaluateCalibration`, `validity/publish-gate.ts#evaluatePublicationGate`, `validity/evidence.ts#parseCalibrationEvidence`, `engine/calibration-registry.ts#calibrationReleaseGate`, `validity/calibration.ts#CALIBRATION_ACCEPTANCE_BLOCKERS`.
- **Change:** Carry the combined verdict (`registryGate.ok && acceptanceGate.ok`, blockers) into `ValidityEvidence.v8` and require it; reject `waived: true` without a matching in-scope review; reconcile metrics against the blockers.
- **Acceptance:** evidence with a failing registry or acceptance gate is refused; fully green calibration evidence still publishes.

### WP-V04 Calibration waiver scope and band metadata (P2)
- **Problem:** Reviews are checked against a hardcoded `asOf` date and a global `packet-v1` version, scope fields are optional, claim bands are never reconciled with acceptance bands, and registry metadata-gap counts never block.
- **Evidence:** `calibration-waiver-scope#CW-02`, `#CW-04`, `calibration-registry-gate#CR-02`, `#CR-03`.
- **Files:** `validity/calibration.ts#deviationReviewFor`, `#calibrationAcceptanceGate`, `#CalibrationDeviationReview`, `engine/calibration-registry.ts#buildCalibrationReport`, `#CalibrationBand`.
- **Change:** Pass a recorded report date, add `sourceVersion` to the band, require range + expiry for accept decisions, key claims and bands by source-register `constantId`, turn metadata gaps into blockers.
- **Acceptance:** a review expiring before the report date blocks and a scope-less accept is rejected; the five committed reviews and matching bands still pass.

### WP-V05 Committed baseline must be beatable and mandatory (P1)
- **Problem:** The committed survivalist NAV is below the cash-out baseline it must beat, so the strict gate returns `pass: false` by construction; recomputation runs only behind an optional `--baseline` flag outside the publication decision, and the plain gate trusts supplied NAVs.
- **Evidence:** `baseline-recompute#BL-01`, `#BL-02`.
- **Files:** `validity/baselines.ts#COMMITTED_BASELINE_GATE_INPUT`, `#evaluateBaselineReleaseGate`, `#evaluateRecomputedBaselineReleaseGate`, `scripts/validity-gates.ts#runCollection`, `scripts/release.ts`, `scripts/baseline-emit.ts`.
- **Change:** Regenerate committed values from `scripts/baseline-emit.ts` (wire it into `package.json`), add baseline evidence to `ValidityEvidence` and a mandatory gate, make the unverified gate module-private.
- **Acceptance:** `evaluateRecomputedBaselineReleaseGate(COMMITTED_BASELINE_GATE_INPUT)` passes and publication refuses a failing baseline; a tampered NAV still fails with an evidence mismatch.

### WP-V06 Scoring policy hash covers the policy; the seal covers the score (P1)
- **Problem:** `SCORING_POLICY_HASH` hashes a hand-picked subset of scoring constants, no committed expected value pins it, and sealed run records fingerprint only provenance - so a consistently edited score or a forged `scoringHash` verifies.
- **Evidence:** `scoring-policy-hash#SP-01`, `#SP-03`, `#SP-04`.
- **Files:** `engine/scoring.ts#SCORING_POLICY_HASH`, `runner/results.ts#resultProvenanceFingerprint`, `#verifySealedRunResultRecord`, `#buildResultProvenance`.
- **Change:** Build the hash from one exhaustive `SCORING_POLICY_INPUTS` record with a partition test, pin an expected hash with a version bump, include a canonical score digest in the fingerprint, compare `provenance.scoringHash` to the live hash during verification.
- **Acceptance:** changing `DEFERRED_SALE_SETTLEMENT_RISK_PCT` changes the hash and a tampered score fails verification; unchanged constants and an unmodified sealed record still verify.

### WP-V07 Catalog constants behind provenance registers, enforced on load (P1)
- **Problem:** `buildCatalogBundle` checks register rows but not that every settling constant is tagged, the provenance hash covers registers rather than catalog values, and the provisional register/coverage assertions are never called on load.
- **Evidence:** `catalog-provenance-register#H-1`, `#H-2`.
- **Files:** `catalog/loader.ts#buildCatalogBundle`, `#hashCatalogProvenance`, `catalog/provisional.ts#assertProvisionalRegister`, `catalog/products.ts`, `catalog/evidence-status.ts#evidenceStatusReport`, `validity/gates.ts`.
- **Change:** Add total constant-to-register coverage for every settling catalog field, a mandatory publication gate comparing the catalog digest, call the register/coverage assertions from `buildCatalogBundle`, expose `provisionalGaps` by default and require verified operator evidence.
- **Acceptance:** injecting an untagged price constant fails load or publication; the committed catalog still loads and publishes.

### WP-V08 Performance and nightly evidence on the release path (P1)
- **Problem:** The budget suite runs only in `--self-check`, which release never invokes; the p95 comparison result is dropped from the profile exit status; the nightly artifact is produced without `--check` against a committed baseline; no performance verdict reaches `validityReleaseReport`; there is no realism-specific budget.
- **Evidence:** `performance-budget-gate#H-1`, `#M-2`, `nightly-harness-gate#M-1`, `realism-performance-parity-gate-farmer#M-2`.
- **Files:** `validity/performance.ts#runPerformanceSuite`, `#comparePerformanceProfile`, `#PERFORMANCE_BASELINE`, `scripts/validity-gates.ts#runCollection`, `#runProfile`, `scripts/release.ts#RELEASE_COMMANDS`, `validity/nightly-harness.ts#buildNightlyArtifact`.
- **Change:** Run the budget suite in `--collect` and fold pass/failures into `publishable` and a validity gate; include `comparison.pass` in the `--profile` exit; commit a known-good nightly artifact and pass `--check`; add a realism workload with its own budget; use strict comparison.
- **Acceptance:** a budget breach blocks the release and a changed nightly seed set is detected; a green run still publishes.

### WP-V09 Errata and retention gating (P2)
- **Problem:** `requiresRerunForRuleChange` is consulted only by `runReleaseWorkflow`; neither the publication gate nor the season report checks it; the errata register's `requiresRerun` never changes a verdict; the retention chain helper compares season ids under a seed-reuse parameter.
- **Evidence:** `errata-rerun-and-retention#M-1`, `#M-2`, `#L-1`.
- **Files:** `validity/errata.ts#requiresRerunForRuleChange`, `#errataGateEvidence`, `#ERRATA_REGISTER`, `scripts/release.ts#evaluateRuleChangeRerun`, `validity/retention.ts#assertReplacementChain`.
- **Change:** Carry the committed rules/scoring hash in the evidence and reject mismatches in `evaluatePublicationGate` and `writeSeasonReport`; fail a mandatory gate on a `requiresRerun` erratum; compare real seeds.
- **Acceptance:** stale pre-rule-change evidence is refused by `publish`; unchanged rules still publish.

### WP-V10 Leaderboard minimum sample and rankability contract (P1)
- **Problem:** `exportLeaderboard` writes the board before the size check (only `publication: true` enforces the five-attempt minimum), `RANKABLE_OUTCOMES` is a mutable exported Set, an undefined outcome ranks, and harness-failure replacement has no executable path though season close requires it.
- **Evidence:** `rankability-min-sample#RK-01`, `#RK-05`, `#RK-07`.
- **Files:** `runner/results.ts#exportLeaderboard`, `#buildLeaderboard`, `runner/rankability.ts#RANKABLE_OUTCOMES`, `#shouldExcludeFromRanking`, `season/manager.ts#replaceHarnessFailedAttempt`, `season/reports.ts#joinBoardViews`.
- **Change:** Make `publication` the default and check size before writing, export a frozen set or predicate, exclude undefined outcomes, add a CLI replacement command that runs the same-seed attempt.
- **Acceptance:** a two-run season leaves no `leaderboard.json`; a five-run season writes it and closes after a harness replacement.

### WP-V11 Reference-year checker validates the whole artifact (P2)
- **Problem:** The checker compares attempts, hashes and outcomes but never the recorded metadata, published NAV ratio bands, harvested-lot field or scenario NAV/profit fields; the harvested-lot count is a constant zero, so its drift check compares 0 to 0.
- **Evidence:** `reference-year-honesty#RY-02`..`#RY-05`.
- **Files:** `scripts/check-reference-year.ts`, `scripts/reference-year.ts`, `scripts/reference-year-common.ts`, `docs/reference/scripted-year-baseline.json`, `runner/scripted.ts`.
- **Change:** Validate the whole artifact shape, compute and assert the scenario NAV ratio band, count harvest reports and assert nonzero, compare every recorded scenario field, share duplicated constants.
- **Acceptance:** a tampered `terminalNavCents` or `days: 200` fails; the corrected committed artifact passes.

### WP-V12 Sharded parity soundness and standard-vs-realism gate (P1)
- **Problem:** `planGridShards` splits the raster without knowing the layer count while `gridShardSum` strides by layers, so non-layer-multiple shard boundaries double-count and skip cells while the parity artifact still reports bit-identical; no validity code hashes a realism-enabled run against the standard run.
- **Evidence:** `realism-performance-parity-gate-farmer#H-1`, `#M-1`.
- **Files:** `engine/spatial/parallel/shards.ts#planGridShards`, `engine/spatial/parallel/kernels.ts#gridShardSum`, `validity/performance.ts#runPerformanceProfile`, `engine/run-config.ts#SPATIAL_DEFAULTS`.
- **Change:** Thread `layers` into `planGridShards`, treat shard bounds as cell-aligned, add a non-divisible multi-layer parity case, and add a fixed-seed `stateHash`/NAV parity test with zones/grid data present vs absent.
- **Acceptance:** a 10-cell × 3-layer / 4-shard case matches the reference sum; the existing divisible fixture still passes.
- **Coordination:** overlaps plan 11 WP-G07 - one owner for the shard plan.

### WP-V13 Seed disclosure and secret scan must be able to fail (P1)
- **Problem:** V12 is the only caller of seed-disclosure/prompt-parity checks and is conditional and never produced by a release command; V9's secret scan sees only caller-supplied secrets (none in release); `writeLeaderboard` treats a `baseSeed` it is publishing as a forbidden operator seed.
- **Evidence:** `scoring-policy-hash#SP-02`, `v9-tool-boundary-security#H-1`, `#M-1`.
- **Files:** `validity/disclosure.ts#evaluateDisclosureGate`, `#assertSeedDisclosure`, `validity/capabilities.ts#capabilityEnforcementReport`, `#secretExposureScan`, `runner/results.ts#writeLeaderboard`, `#committedPublicationSeeds`.
- **Change:** Build V12 evidence from the committed seed and public artifacts as a release step, scan real artifacts against environment-sourced secrets, walk parsed values rather than substring matching, and decide whether `baseSeed` is public.
- **Acceptance:** a leaked seed or credential blocks the release and a base-seed leaderboard writes; an unrelated literal operator seed is still rejected.

### WP-V14 Mandatory gate set and release/publish wiring (P1)
- **Problem:** Conditional sections (V10-V12) are appended only when supplied, the strict profile has no caller and `--strict` is not parsed, the season report path passes no validity report, and the release artifact trusts a `publishable` flag that ignores the baseline gate.
- **Evidence:** `release-publication-seam#H-1`, `publication-gate#PG-05`, `fairness-knob-pinning#FK-05`, `rankability-min-sample#RK-04`.
- **Files:** `validity/gates.ts#evaluateValidityGates`, `#MANDATORY_GATE_IDS`, `validity/publish-gate.ts#evaluatePublicationGate`, `season/reports.ts#writeSeasonReport`, `season/cli.ts`.
- **Change:** Make V10-V12 mandatory on the publication path (or wire the strict profile), pass the season's own validity report into `writeSeasonReport`, include `baselineGate.pass` in `publishable`, document flags and exit codes.
- **Acceptance:** evidence without disclosure or a board count fails; complete evidence still publishes.

### WP-V15 Release surfaces exposed and settling (P2)
- **Problem:** `publish` hardcodes `emitted: false` and calibration/validity status helpers are not exported through the public API or CLI; `GATE_NAMES` is private despite being documented as authoritative; an input field is accepted but ignored.
- **Evidence:** `publication-gate#PG-06`, `calibration-registry-gate#CR-06`.
- **Files:** `cli.ts`, `public/ops-validity.ts`, `validity/gates.ts#GATE_NAMES`, `validity/capabilities.ts#capabilityEnforcementReport`.
- **Change:** Implement a publication sink (or rename to `publish-check`), export read-only calibration/validity status, add `farmbench calibration report`, export `GATE_NAMES`, remove or honour `declaredToolsOnly`.
- **Acceptance:** an allowed decision writes exactly one entry and `farmbench calibration report --help` resolves; a refused decision writes nothing.

### WP-V16 Evidence base cannot substitute for a live run (P2)
- **Problem:** `--base` can substitute a declared V7 dominance sweep for a real one (V7 has no verifier), cannot carry V11/V12 so disclosure completeness is untestable, and the completeness policy exists twice with one caller.
- **Evidence:** `evidence-assembly-completeness#M-1`, `#M-2`.
- **Files:** `validity/evidence.ts#collectAutomatedValidityEvidence`, `#validityEvidenceComplete`, `scripts/validity-gates.ts#normalizeEvidenceBase`, `#runCollection`.
- **Change:** Ignore `base.dominance` in collection and add a `verifyDominance`, accept V11/V12 in the base merge and add a disclosure collector, call `validityEvidenceComplete` from `runCollection`.
- **Acceptance:** a base claiming a four-seed sweep without one fails V7; a complete collected artifact still passes.

### WP-V17 Fairness records include and validate the knobs they carry (P2)
- **Problem:** V1 compares model rows to each other but not to the season, has no fields for horizon/execution path/catalog, accepts arbitrary knob values, treats absent stance separability as pass, has an unwired V12 profile-parity verifier, and `assertFairnessSettings` is dead code.
- **Evidence:** `fairness-knob-pinning#FK-04`, `#FK-07`, `publication-gate#PG-09`.
- **Files:** `validity/gates.ts#FairnessModelEvidence`, `#evaluateFairness`, `#ValidityVerifiers`, `validity/disclosure.ts#assertFairnessSettings`, `validity/production-verifiers.ts#createProductionVerifiers`, `cli/commands/run.ts`.
- **Change:** Bind the evidence model list to the season's model set, add horizon/execution-path/catalog fields, validate knob values against published unions and bounds, require a stance-separability report, wire a profile-parity verifier, call or delete `assertFairnessSettings`.
- **Acceptance:** a season with one model missing or a changed `--years` fails V1; an unchanged, fully listed season passes.

## 5. Suggested session split

| Sub-session | Work packages | Rationale |
|---|---|---|
| A - Fail-closed gates | WP-V01, WP-V02, WP-V14 | Same verifier/gate wiring; P0 first |
| B - Calibration & baseline | WP-V03, WP-V04, WP-V05 | Registry/acceptance/baseline evidence |
| C - Policy identity | WP-V06, WP-V07, WP-V09, WP-V13 | Hash/register/errata/disclosure |
| D - Performance & parity | WP-V08, WP-V12 | Performance suite + sharded parity |
| E - Boards & artifacts | WP-V10, WP-V11, WP-V15, WP-V16, WP-V17 | Leaderboard/reference/surfaces |

## 6. Coordination and deferral notes

- Shared files with plan 11 (`validity/performance.ts`), plan 19 (testing), plan 14 (integrity). Check `LEDGER.json`/`CORE_BACKLOG.json` for in-progress claims and `git status`; defer contended WPs (see `00-coordination-and-deferral-protocol.md`).
- `core_proposals/08` frames the facade/observation backlog; link it.
- Owner decisions: whether `publish` settles an artifact; whether `baseSeed` is public; strict profile adoption; the baseline beatability rule; realism workload/budget.

## 7. Definition of done

- Each P0/P1 WP lands with targeted positive/negative tests and a re-read of one representative audit.
- Only targeted checks; never the full suite or check chain.
- Record closed finding ids per audit path in the progress note.
