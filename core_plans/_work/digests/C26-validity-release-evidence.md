# Digest C26 - validity-release-evidence
Scope: 17 audits (agent-extra-readiness/validity). Severity totals: C0 H21 M44 L37 I13.
Audits digested: baseline-recompute, calibration-registry-gate, calibration-waiver-scope, catalog-provenance-register, errata-rerun-and-retention, evidence-assembly-completeness, exploit-metamorphic-coverage, fairness-knob-pinning, nightly-harness-gate, performance-budget-gate, publication-gate, rankability-min-sample, realism-performance-parity-gate-farmer, reference-year-honesty, release-publication-seam, scoring-policy-hash, v9-tool-boundary-security

## Clusters
### K1. Mandatory validity gates accept self-attested evidence (H5 M3 L2; 10 findings across 6 audits)
- Root cause: Gate evaluators trust numbers carried in the evidence JSON while verifiers are optional or recompute something else, so fairness hashes, V5 viability/NAV, V6/V7/V10/V11 totals and the seed-set commitment can all be asserted by the evidence author.
- Modules/files: `validity/gates.ts#evaluateFairness`, `#evaluateReference`, `#evaluateExploits`, `#evaluateNightly`, `#evaluateRankedSample`; `validity/production-verifiers.ts#createProductionVerifiers`; `validity/evidence.ts#buildValidityEvidence`; `validity/exploits.ts#assertExploitBotCoverage`.
- Representative findings: `reference-year-honesty#RY-01` - The V5 publication gate is not fed by the reference-year recomputation; `fairness-knob-pinning#FK-01` - V1 fairness evidence is entirely hand-authored; nothing computes the pinned hashes from a run; `release-publication-seam#H-2` - V7 dominance is unverified at the publication gate; `publication-gate#PG-07` - V6 and V11 pass without any verifier
- Fix sketch: Require a verifier for every mandatory gate that recomputes from the run/manifest (fairness hashes from `AttemptManifest`, reference policy from `computeReferenceAttempts`, dominance from `collectDominanceEvidence(4)`, rankable rows from run outcomes, executed exploit/metamorphic coverage in preflight); fail closed when a verifier is missing.
- Acceptance: a season with one changed inspection probability fails V1 without a hand edit; an unchanged green season still passes every mandatory gate
- Priority: P0 - publication can approve on hand-written evidence.

### K2. The release validity command is deterministically red for V1, V3 and V6 (H3; 3 findings across 1 audit)
- Root cause: The `--collect` path feeds evidence the production verifier cannot match: engine exploit probes are added to V6 totals but not recomputed, the rules hash is dropped by the base normalizer, and no `--archive-dir` mapping reaches V3's verifier.
- Modules/files: `scripts/validity-gates.ts#runCollection`, `#normalizeEvidenceBase`, `#productionInputFromArgs`; `scripts/release.ts#RELEASE_COMMANDS`; `validity/production-verifiers.ts#createProductionVerifiers`.
- Representative findings: `publication-gate#PG-01` - V6 always fails on the release collection path; `publication-gate#PG-02` - V1 can never bind the rules hash on the release collection path; `publication-gate#PG-03` - V3 archive verifier is unsatisfiable in the release workflow
- Fix sketch: Align verifier and collector (recompute engine probes or keep them in an additive field), preserve `committedRulesHash`/`committedScoringHash` in `normalizeEvidenceBase` and pass a rules hash, derive archive directories from the collected `--archive` entries.
- Acceptance: `validity:gates --collect` on a green season exits 0; a mismatched engine probe or tampered rules hash still fails
- Priority: P0 - every release is blocked by construction.

### K3. Calibration verdicts do not constrain the publication decision (H2 M3 L1; 6 findings across 3 audits)
- Root cause: V8 consumes per-metric `withinBand`/`waived` booleans and the publication gate surfaces `calibrationBlockers` without consulting them, so the registry gate, acceptance gate and deliberately red blocker bands can all be failing while publication is allowed.
- Modules/files: `validity/gates.ts#evaluateCalibration`; `validity/publish-gate.ts#evaluatePublicationGate`; `validity/evidence.ts#parseCalibrationEvidence`; `engine/calibration-registry.ts#calibrationReleaseGate`; `validity/calibration.ts#CALIBRATION_ACCEPTANCE_BLOCKERS`.
- Representative findings: `calibration-registry-gate#CR-01` - The publication gate can approve while the registry gate blocks; `calibration-waiver-scope#CW-01` - V8 trusts caller-supplied `waived` booleans; review scope is bypassed on the public path; `calibration-waiver-scope#CW-05` - The acceptance gate does not constrain the V8 publication decision; `publication-gate#PG-04` - V8 passes on a partial metric list; acceptance blockers are advisory only
- Fix sketch: Carry the combined verdict (`registryGate.ok && acceptanceGate.ok`, blockers) into `ValidityEvidence.v8` and require it in `evaluateCalibration`; reject `waived: true` without a matching in-scope review; reconcile metrics against `CALIBRATION_ACCEPTANCE_BLOCKERS`.
- Acceptance: evidence with a failing registry or acceptance gate is refused; fully green calibration evidence still publishes
- Priority: P1 - a blocked calibration can publish.

### K4. Calibration waiver scope and band metadata are unvalidated (M5 L1; 6 findings across 2 audits)
- Root cause: Reviews are checked against a hardcoded `asOf` date and a global `packet-v1` version, scope fields are optional, claim bands are never reconciled with acceptance bands, and registry metadata-gap counts never block.
- Modules/files: `validity/calibration.ts#deviationReviewFor`, `#calibrationAcceptanceGate`, `#CalibrationDeviationReview`; `engine/calibration-registry.ts#buildCalibrationReport`, `#CalibrationBand`.
- Representative findings: `calibration-waiver-scope#CW-02` - Expiry is evaluated against a hardcoded past date; `calibration-waiver-scope#CW-04` - Scope fields are optional, so omission yields an unbounded, never-expiring waiver; `calibration-registry-gate#CR-02` - Two unrelated band definitions with no reconciliation; `calibration-registry-gate#CR-03` - Registry metadata gaps are counted but never block
- Fix sketch: Pass a recorded report date instead of the constant, add `sourceVersion` to `CalibrationBand`, require range+expiry for accept decisions, key claims and bands by source-register `constantId`, turn metadata gaps into blockers.
- Acceptance: a review expiring before the report date blocks and a scope-less accept is rejected; the five committed reviews and matching bands still pass
- Priority: P2 - compliance drift, no direct cash effect.

### K5. The committed baseline gate is self-contradictory and optional (H2 M2 L2; 6 findings across 1 audit)
- Root cause: The committed survivalist NAV is below the cash-out baseline it must beat, so the strict gate returns `pass: false` by construction; recomputation runs only behind an optional `--baseline` flag outside the publication decision, and the plain gate trusts supplied NAVs.
- Modules/files: `validity/baselines.ts#COMMITTED_BASELINE_GATE_INPUT`, `#evaluateBaselineReleaseGate`, `#evaluateRecomputedBaselineReleaseGate`; `scripts/validity-gates.ts#runCollection`; `scripts/release.ts`; `scripts/baseline-emit.ts`.
- Representative findings: `baseline-recompute#BL-01` - The committed baseline evidence cannot pass its own beatability rule; `baseline-recompute#BL-02` - Baseline recomputation is optional and outside the publication decision
- Fix sketch: Regenerate committed values from `scripts/baseline-emit.ts` (wire it into `package.json`), add baseline evidence to `ValidityEvidence` and a mandatory gate, make the unverified gate module-private.
- Acceptance: `evaluateRecomputedBaselineReleaseGate(COMMITTED_BASELINE_GATE_INPUT)` passes and publication refuses a failing baseline; a tampered NAV still fails with an evidence mismatch
- Priority: P1 - the release baseline check is permanently red and unenforced.

### K6. Scoring policy identity does not cover the policy and the seal does not cover the score (H1 M3; 4 findings across 1 audit)
- Root cause: `SCORING_POLICY_HASH` hashes a hand-picked subset of scoring constants, no committed expected value pins it, and sealed run records fingerprint provenance only, so a consistently edited score or a forged `scoringHash` verifies.
- Modules/files: `engine/scoring.ts#SCORING_POLICY_HASH`; `runner/results.ts#resultProvenanceFingerprint`, `#verifySealedRunResultRecord`, `#buildResultProvenance`.
- Representative findings: `scoring-policy-hash#SP-01` - `SCORING_POLICY_HASH` does not cover every score-affecting policy input; `scoring-policy-hash#SP-03` - The seal covers provenance, not the score; `scoring-policy-hash#SP-04` - The recorded `scoringHash` is never compared to the live policy
- Fix sketch: Build the hash from one exhaustive `SCORING_POLICY_INPUTS` record with a partition test, pin an expected hash with a version bump, include a canonical score digest in the fingerprint, compare `provenance.scoringHash` to the live hash during verification.
- Acceptance: changing `DEFERRED_SALE_SETTLEMENT_RISK_PCT` changes the hash and a tampered score fails verification; unchanged constants and an unmodified sealed record still verify
- Priority: P1 - policy edits and forged records are undetectable.

### K7. Catalog constants are outside the provenance registers and register enforcement is not on the load path (H2 M3 L2; 7 findings across 1 audit)
- Root cause: `buildCatalogBundle` checks register rows but not that every settling catalog constant is tagged, the provenance hash covers registers rather than catalog values, and the provisional register/coverage assertions are never called on load.
- Modules/files: `catalog/loader.ts#buildCatalogBundle`, `#hashCatalogProvenance`; `catalog/provisional.ts#assertProvisionalRegister`; `catalog/products.ts`; `catalog/evidence-status.ts#evidenceStatusReport`; `validity/gates.ts`.
- Representative findings: `catalog-provenance-register#H-1` - Untagged catalog constants bypass both registers and can reach a published run; `catalog-provenance-register#H-2` - Provisional register is not enforced on catalog load
- Fix sketch: Add total constant-to-register coverage for every settling catalog field, a mandatory publication gate comparing the catalog digest, call the provisional register/coverage assertions from `buildCatalogBundle`, expose `provisionalGaps` by default and require verified operator evidence.
- Acceptance: injecting an untagged price constant fails load or publication; the committed catalog still loads and publishes
- Priority: P1 - a price edit reaches a published run.

### K8. Performance and nightly evidence are collected but not on the release or publish path (H1 M5 L3; 9 findings across 3 audits)
- Root cause: The budget suite runs only in `--self-check`, which release never invokes, the p95 comparison result is dropped from the profile exit status, the nightly artifact is produced without `--check` against a committed baseline, and no performance verdict reaches `validityReleaseReport`.
- Modules/files: `validity/performance.ts#runPerformanceSuite`, `#comparePerformanceProfile`, `#PERFORMANCE_BASELINE`; `scripts/validity-gates.ts#runCollection`, `#runProfile`; `scripts/release.ts#RELEASE_COMMANDS`; `validity/nightly-harness.ts#buildNightlyArtifact`.
- Representative findings: `performance-budget-gate#H-1` - `PERFORMANCE_BUDGETS` checks never run on the release path; `performance-budget-gate#M-2` - Performance is outside `validityReleaseReport`, so `publish` cannot gate on it; `nightly-harness-gate#M-1` - The nightly artifact is never compared against a baseline; `realism-performance-parity-gate-farmer#M-2` - No realism-specific performance label or budget
- Fix sketch: Run the budget suite in `--collect` and fold `pass`/`failures` into `publishable` and a validity gate (e.g. V14), include `comparison.pass` in the `--profile` exit, commit a known-good nightly artifact and pass `--check`, add a realism-enabled workload with its own budget, use the strict comparison.
- Acceptance: a budget breach blocks the release and a changed nightly seed set is detected; a green run still publishes
- Priority: P1 - a performance regression cannot block a release.

### K9. Errata and retention are advisory outside the release wrapper (M2 L2; 4 findings across 1 audit)
- Root cause: `requiresRerunForRuleChange` is consulted only by `runReleaseWorkflow`, neither the publication gate nor the season report checks it, the errata register's `requiresRerun` never changes a verdict, and the retention chain helper compares season ids under a seed-reuse parameter.
- Modules/files: `validity/errata.ts#requiresRerunForRuleChange`, `#errataGateEvidence`, `#ERRATA_REGISTER`; `scripts/release.ts#evaluateRuleChangeRerun`; `validity/retention.ts#assertReplacementChain`.
- Representative findings: `errata-rerun-and-retention#M-1` - Rule-change rerun is enforced only by the release wrapper; `errata-rerun-and-retention#M-2` - The errata register's `requiresRerun` is advisory-only; `errata-rerun-and-retention#L-1` - `assertReplacementChain` passes season equality as `sameSeed`
- Fix sketch: Carry the committed rules/scoring hash in the evidence and reject mismatches in `evaluatePublicationGate` and `writeSeasonReport`, fail a mandatory gate on a `requiresRerun` erratum, compare real seeds in `assertReplacementChain`.
- Acceptance: stale pre-rule-change evidence is refused by `publish`; unchanged rules still publish
- Priority: P2 - evidence can be republished after a rule change.

### K10. A weak leaderboard is persisted and rankability is a mutable, permissive contract (H1 M2 L3; 6 findings across 1 audit)
- Root cause: `exportLeaderboard` writes the board before the size check (only `publication: true` enforces the five-attempt minimum), `RANKABLE_OUTCOMES` is a mutable exported Set, an undefined outcome ranks, and harness-failure replacement has no executable path even though season close requires it.
- Modules/files: `runner/results.ts#exportLeaderboard`, `#buildLeaderboard`; `runner/rankability.ts#RANKABLE_OUTCOMES`, `#shouldExcludeFromRanking`; `season/manager.ts#replaceHarnessFailedAttempt`; `season/reports.ts#joinBoardViews`.
- Representative findings: `rankability-min-sample#RK-01` - A sub-five leaderboard is persisted before any size check; `rankability-min-sample#RK-05` - `RANKABLE_OUTCOMES` is a mutable exported Set; `rankability-min-sample#RK-07` - An undefined outcome is treated as rankable
- Fix sketch: Make `publication` the default and check size before writing, export a frozen set or predicate, exclude undefined outcomes, add a CLI replacement command that runs the same-seed attempt.
- Acceptance: a two-run season leaves no `leaderboard.json`; a five-run season writes it and closes after a harness replacement
- Priority: P1 - a weak board is silently persisted.

### K11. The reference-year checker validates only a subset of the committed artifact (M4 L4; 8 findings across 1 audit)
- Root cause: The checker compares attempts, hashes and outcomes but never the recorded metadata, published NAV ratio bands, harvested-lot field or scenario NAV/profit fields; the harvested-lot count is a constant zero, so its drift check compares 0 to 0.
- Modules/files: `scripts/check-reference-year.ts`; `scripts/reference-year.ts`; `scripts/reference-year-common.ts`; `docs/reference/scripted-year-baseline.json`; `runner/scripted.ts`.
- Representative findings: `reference-year-honesty#RY-02` - Artifact metadata fields are never validated; `reference-year-honesty#RY-03` - Published mechanic bands are never applied; `reference-year-honesty#RY-04` - The harvested-lot field is a constant zero in the committed artifact; `reference-year-honesty#RY-05` - Recorded mechanic-scenario NAV/profit fields are never compared
- Fix sketch: Validate the whole artifact shape, compute and assert the scenario NAV ratio band, count harvest reports (or filter on produce ids) and assert nonzero, compare every recorded scenario field, share duplicated constants via `reference-year-common.ts`.
- Acceptance: a tampered `terminalNavCents` or `days: 200` fails; the corrected committed artifact passes
- Priority: P2 - reference evidence cannot catch several regressions.

### K12. Sharded Night-close parity is unsound and no standard-vs-realism parity gate exists (H1 M1 L1; 3 findings across 1 audit)
- Root cause: `planGridShards` splits the raster without knowing the layer count while `gridShardSum` strides by layers, so non-layer-multiple shard boundaries double-count and skip cells while the parity artifact still reports bit-identical; separately no validity code hashes a realism-enabled run against the standard run.
- Modules/files: `engine/spatial/parallel/shards.ts#planGridShards`; `engine/spatial/parallel/kernels.ts#gridShardSum`; `validity/performance.ts#runPerformanceProfile`; `engine/run-config.ts#SPATIAL_DEFAULTS`.
- Representative findings: `realism-performance-parity-gate-farmer#H-1` - Sharded Night-close parity is unsound for layer counts that do not divide shard boundaries; `realism-performance-parity-gate-farmer#M-1` - No automated `standard`-vs-realism hash/NAV parity gate
- Fix sketch: Thread `layers` into `planGridShards`, treat shard bounds as cell-aligned, add a non-divisible multi-layer parity case, and add a fixed-seed `stateHash`/NAV parity test with zones/grid data present vs absent.
- Acceptance: a 10-cell x 3-layer / 4-shard case matches the reference sum; the existing divisible fixture still passes
- Priority: P1 - the optimized path silently drops a correctness constraint.

### K13. Seed disclosure is vacuous on the release path and self-blocks on the leaderboard (H2 M1 L2; 5 findings across 2 audits)
- Root cause: V12 is the only caller of seed-disclosure/prompt-parity checks and is conditional and never produced by a release command, V9's secret scan sees only caller-supplied secrets (none in release), and `writeLeaderboard` treats a `baseSeed` it is publishing as a forbidden operator seed.
- Modules/files: `validity/disclosure.ts#evaluateDisclosureGate`, `#assertSeedDisclosure`; `validity/capabilities.ts#capabilityEnforcementReport`, `#secretExposureScan`; `runner/results.ts#writeLeaderboard`, `#committedPublicationSeeds`.
- Representative findings: `scoring-policy-hash#SP-02` - Leaderboard seed hygiene self-blocks records carrying `baseSeed`; `v9-tool-boundary-security#H-1` - Seed disclosure and prompt parity never reach a release decision; `v9-tool-boundary-security#M-1` - The V9 secret-exposure scan is vacuous in the release path
- Fix sketch: Build V12 evidence from the committed seed and public artifacts as a release step, scan real artifacts against environment-sourced secrets, walk parsed values rather than substring matching, and decide whether `baseSeed` is public (strip it or stop scanning it).
- Acceptance: a leaked seed or credential blocks the release and a base-seed leaderboard writes; an unrelated literal operator seed is still rejected
- Priority: P1 - disclosure and secret checks cannot fail a release.

### K14. Gate requiredness and release/publish wiring differ by entry point (H1 M4 L3; 8 findings across 4 audits)
- Root cause: Conditional sections (V10-V12) are appended only when supplied, the strict profile has no caller and `--strict` is not parsed, the season report path passes no validity report, and the release artifact trusts a `publishable` flag that ignores the baseline gate.
- Modules/files: `validity/gates.ts#evaluateValidityGates`, `#MANDATORY_GATE_IDS`; `validity/publish-gate.ts#evaluatePublicationGate`; `season/reports.ts#writeSeasonReport`; `season/cli.ts`.
- Representative findings: `release-publication-seam#H-1` - The season report write is not gated by V1-V9 in the production path; `publication-gate#PG-05` - Strict publication profile has no live caller; `fairness-knob-pinning#FK-05` - Dropping a conditional evidence section removes the check instead of failing; `rankability-min-sample#RK-04` - V10 is conditional and absent from the mandatory gate set
- Fix sketch: Make V10-V12 mandatory on the publication path (or wire the strict profile), compute and pass the season's own validity report into `writeSeasonReport`, include `baselineGate.pass` in `publishable`, document accepted flags and exit codes.
- Acceptance: evidence without disclosure or a board count fails; complete evidence still publishes
- Priority: P1 - omitting evidence removes the check.

### K15. Release surfaces are not exposed or do not settle (M1 L4; 5 findings across 4 audits)
- Root cause: `publish` hardcodes `emitted: false`, and calibration/validity status helpers are not exported through the public API or CLI, so an agent cannot discover or invoke them; `GATE_NAMES` is private despite being documented as authoritative, and an input field is accepted but ignored.
- Modules/files: `cli.ts`; `public/ops-validity.ts`; `validity/gates.ts#GATE_NAMES`; `validity/capabilities.ts#capabilityEnforcementReport`.
- Representative findings: `publication-gate#PG-06` - `publish` never emits an artifact, even when allowed; `calibration-registry-gate#CR-06` - Calibration registry is not exposed through the public API or CLI
- Fix sketch: Implement a publication sink (or rename to `publish-check`), export read-only calibration/validity status accessors, add `farmbench calibration report`, export `GATE_NAMES` from `ops-validity.ts`, and remove or honour `declaredToolsOnly`.
- Acceptance: an allowed decision writes exactly one entry and `farmbench calibration report --help` resolves; a refused decision writes nothing
- Priority: P2 - usability and settlement, not gate correctness.

### K16. Evidence assembly can be satisfied by a base file instead of a live run (M2 L2; 4 findings across 1 audit)
- Root cause: `--base` can substitute a declared V7 dominance sweep for a real one (V7 has no verifier), cannot carry V11/V12 at all so disclosure completeness is untestable, and the completeness policy exists twice with only one caller.
- Modules/files: `validity/evidence.ts#collectAutomatedValidityEvidence`, `#validityEvidenceComplete`; `scripts/validity-gates.ts#normalizeEvidenceBase`, `#runCollection`.
- Representative findings: `evidence-assembly-completeness#M-1` - `--base` can substitute for the live V7 dominance sweep, and V7 has no verifier; `evidence-assembly-completeness#M-2` - `--base` cannot carry V11/V12, so disclosure completeness is untestable and unhonourable
- Fix sketch: Ignore `base.dominance` in collection and add a `verifyDominance`, accept V11/V12 in the base merge and add a disclosure collector, call `validityEvidenceComplete` from `runCollection`.
- Acceptance: a base claiming a four-seed sweep without one fails V7; a complete collected artifact still passes
- Priority: P2 - evidence can be faked through the base merge.

### K17. Fairness records omit observing knobs and do not validate the knobs they carry (M3 L3; 6 findings across 2 audits)
- Root cause: V1 compares model rows to each other but not to the season, has no fields for horizon/execution path/catalog, accepts arbitrary knob values, treats absent stance separability as pass, and has an unwired V12 profile-parity verifier; `assertFairnessSettings` is dead code.
- Modules/files: `validity/gates.ts#FairnessModelEvidence`, `#evaluateFairness`, `#ValidityVerifiers`; `validity/disclosure.ts#assertFairnessSettings`; `validity/production-verifiers.ts#createProductionVerifiers`; `cli/commands/run.ts`.
- Representative findings: `fairness-knob-pinning#FK-07` - Horizon, execution path and catalog are observing knobs with no fairness field; `fairness-knob-pinning#FK-04` - `assertFairnessSettings` is dead code and weaker than V1; `publication-gate#PG-09` - V12 profile-parity verifier is never supplied in production
- Fix sketch: Bind the evidence model list to the season's model set, add horizon/execution-path/catalog fields, validate knob values against published unions and bounds, require a stance-separability report, wire a profile-parity verifier, and call or delete `assertFairnessSettings`.
- Acceptance: a season with one model missing or a changed `--years` fails V1; an unchanged, fully listed season passes
- Priority: P2 - fairness claims are incomplete rather than false.

## Cross-cutting root causes
- Hand-authored evidence is never independently recomputed - K1, K16, K17.
- Release `--collect` and `farmbench publish` evaluate different gate sets - K2, K3, K14.
- Metrics that cannot change a decision - K4, K9, K11, K14.
- Committed constants and artifacts drift from the engine - K5, K8, K11.
- Policy/register identity does not cover the policy - K6, K7, K13.
- Conditional wiring lets omitted evidence remove a check - K1, K3, K14.

## Backlog overlap hints
- Validity gates and the publication decision - likely overlaps CORE_BACKLOG modules: scoring, facade.
- Calibration bands and registry - likely overlaps CORE_BACKLOG modules: market-prices-premiums, weather, grading-tables.
- Baseline, performance and nightly evidence - likely overlaps CORE_BACKLOG modules: scoring.
- Catalog provenance coverage - likely overlaps CORE_BACKLOG modules: catalog-entities, market-prices-premiums.
- Scoring policy hash and sealed results - likely overlaps CORE_BACKLOG modules: scoring.
- Seed disclosure and public artifacts - likely overlaps CORE_BACKLOG modules: observe, markets.
- Reference-year checker - likely overlaps CORE_BACKLOG modules: scoring.
- Rankability and leaderboard - likely overlaps CORE_BACKLOG modules: scoring.
- Errata and retention - likely overlaps CORE_BACKLOG modules: storage-logistics, compliance-system.
- Realism parity workload - likely overlaps CORE_BACKLOG modules: scoring, sensor-content.

## Context notes
- Every audit is source-only: no runtime probe was run, so all findings are static traces (some with arithmetic on committed constants), not observed behaviour. The one worked counterexample is `realism-performance-parity-gate-farmer#H-1` (10 cells x 3 layers, 4 shards).
- All 17 findings files were readable; none missing or unreadable.
- Info findings (13) mostly report that suspected dead seams do NOT reproduce (exploit coverage callers, nightly harness, performance comparison, V9 boundary measurement, dominance seed default); `catalog-provenance-register#I-1` confirms the hash-binding mechanism itself is correct.
- Duplicated findings across audits: `fairness-knob-pinning#FK-09` = `publication-gate#PG-09` (V12 profile-parity verifier missing); `calibration-waiver-scope#CW-07` = `calibration-registry-gate#CR-04` (V8 evidence written from a blocked report); `performance-budget-gate#M-3` overlaps `realism-performance-parity-gate-farmer#M-2` (strict comparison has no caller); `publication-gate#PG-05` = `evidence-assembly-completeness#L-2` (`--strict` unreachable).
- Severity totals are counted from section headings (C0 H21 M44 L37 I13); no audit reported a Critical.
- Owner decisions: whether `publish` should settle an artifact (PG-06), whether `baseSeed` is public (SP-02), adoption of the strict profile (PG-05), the baseline beatability rule (BL-01), and the realism workload/budget (M-2).
