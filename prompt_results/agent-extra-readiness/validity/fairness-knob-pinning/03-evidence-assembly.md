# Stage 3 - Evidence assembly

Docs read for this stage: `lat.md/validity-evidence.md#Automated evidence assembly`, `lat.md/design-decisions.md#Evidence over claims`, `lat.md/validity.md#Independent verifiers`.

## Contract

Evidence is supposed to be collected and pinned, not asserted in prose. `src/farmbench/validity/evidence.ts#buildValidityEvidence` maps supplied inputs onto v1-v13 keys and omits absent sections; `#collectAutomatedValidityEvidence` auto-fills deterministic V6/V7/V9 sections (and V13) from live harnesses while "externally derived V1-V5 and V8 remain opt-in so missing evidence still fails closed" (`lat.md/validity-evidence.md`). A missing section is supposed to be a failing gate.

## Trace

- `src/farmbench/validity/evidence.ts#buildValidityEvidence` (lines 116-185): `v1` is emitted only when **both** `input.committedSeedSetHash` and `input.models` are supplied. There is no derivation of `models` from a run or season manifest anywhere in `src/` or `scripts/` - `promptHash` appears only in `gates.ts`, `disclosure.ts` and tests.
- `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence` (lines 458-506): fills `exploits`, `dominance`, `coverage`, `security`; never `committedSeedSetHash`/`models` and never `disclosure`.
- `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` (lines 63-149): reads the operator's `--evidence` JSON, normalizes it through `src/farmbench/validity/evidence.ts#normalizeEvidenceInput`, and always injects `v10` (`evidenceFromInput`, lines 172-183). V10's count is `0` unless `--board` is supplied.
- `src/farmbench/validity/publish-gate.ts#verifierInputFromArgs` (lines 212-260): maps `--season-seed`, `--season-seed-salt`, `--rules-hash`, `--archive-dir`, `--secret`, `--public-payload` and `--attempts`. Only `--attempts` feeds fairness.
- `scripts/validity-gates.ts#runCollection` (~lines 171-280): accepts `--base`, `--archive`, `--calibration-evidence`, `--baseline`, `--season-seed`, `--archive-dir`, `--secret`, `--public-payload`; it has no `--attempts` and no `--board`, so the collection path can never satisfy V1 or V10.
- `scripts/validity-gates.ts#runSelfCheck` (lines 335-430): feeds only auto-collected evidence into `validityReleaseReport` and requires `release.publishable` for `pass`, so `pass` is always false (F-14).

## Helpers named by the docs and their live callers

| Helper | Live caller | Status |
| --- | --- | --- |
| `src/farmbench/validity/disclosure.ts#assertFairnessSettings` | none (not even tests; listed in `scripts/unused-exports-baseline.json:227`) | dead, F-17 |
| `src/farmbench/validity/disclosure.ts#buildSeedDisclosure` | tests only (`tests/unit/validity/scoring-validity.test.ts`) | no production caller, F-06 |
| `src/farmbench/validity/disclosure.ts#promptParityGate` | `src/farmbench/validity/disclosure.ts#evaluateDisclosureGate` (+ tests) | gate-internal only |
| `src/farmbench/validity/disclosure.ts#evaluateDisclosureGate` | `src/farmbench/validity/gates.ts#evaluateDisclosure` | no evidence producer |
| `src/farmbench/runner/conduct.ts#buildStanceSeparabilityReport` | none outside `src/farmbench/public/ops-runner.ts` export | no production caller, F-12 |
| `src/farmbench/season/manager.ts#commitEffectiveSeedSet` | `src/farmbench/season/cli.ts#runSeasonCli` (envelope label only) | not consumed by V1, F-02/F-19 |
| `src/farmbench/validity/evidence.ts#fairnessRecomputationFromAttempts` | `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` | live but partial (F-02/F-04) |

## Assessment

What works: V6/V7/V9/V13 have real collectors, archives can be collected with `collectArchiveEvidence`, calibration evidence has a parser, and nightly evidence can be collected through the production verifier when `--collect-harness` is set.

What is broken for an agent:
- The one fairness-relevant section that is supposed to be assembled (V1) has no assembler. An operator must hand-author six hashes per model, four of which the gate does not even require at runtime.
- V12 has no assembler either, while the strict profile (the CLI default) requires it.
- The scripted collection path cannot produce a passing V1 or V10 at all.

Fixes: see F-06, F-11, F-12, F-14, F-17 in `findings-and-fixes.md`.
