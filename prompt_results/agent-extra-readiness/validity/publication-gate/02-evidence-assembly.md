# Stage 2 - Evidence assembly

Does a fixed-seed season produce the artifacts the gates consume, or are they supplied by hand?

## Intended contract

`lat.md/validity-evidence.md#Automated evidence assembly` says `buildValidityEvidence` maps supplied inputs onto v1-v13 keys and omits absent sections, `collectAutomatedValidityEvidence` auto-fills only the deterministic V6/V7/V9 sections, and externally derived V1-V5/V8 remain opt-in so missing evidence fails closed.

## What works

- `buildValidityEvidence` (`src/farmbench/validity/evidence.ts:109-178`) omits every section that was not supplied, and `ValidityEvidence` has every section optional (`gates.ts:196-262`), so absent evidence becomes a failing `missing()` gate rather than a pass.
- `normalizeEvidenceInput` (`evidence.ts:253-351`) accepts flat or nested `evidence` input, rejects non-object `vN` sections, and maps `v11`/`v12` aliases onto `nightly`/`disclosure`.
- `collectAutomatedValidityEvidence` (`evidence.ts:414-462`) measures V6/V7/V9 from live harnesses and the real tool registry instead of trusting constants.
- `collectArchiveEvidence` (`evidence.ts:473-514`) reads and verifies real archive manifests and defaults `reportMatchesSavedScore` to false when it cannot be checked.
- A scripted fixed-seed year does persist a scored run: `farmbench run --driver scripted_farm_year --seed 1` calls `persistScoredRun` (`src/farmbench/cli/commands/run.ts:92-153`, invoked at `:307-319`), which writes a run manifest and archive manifest (`:143-149`).

## What is broken or missing for an agent

1. **V1 rules/scoring hashes are dropped on the release collection path.** `scripts/validity-gates.ts#normalizeEvidenceBase` maps only `committedSeedSetHash` and `models` from a supplied `v1` section (`scripts/validity-gates.ts:473-476`). `committedRulesHash`/`committedScoringHash` are silently discarded even though the source-level normalizer keeps them (`src/farmbench/validity/evidence.ts:297-308`). Combined with stage 3, V1 can never bind rules.
2. **No season produces V1-V5/V8 evidence automatically.** Only V6/V7/V9/V13 are auto-collected; the fixed-seed season produces an archive, but the seed-set/model fairness rows, outcomes, golden coverage, reference policy and calibration metrics must be authored externally.
3. **The no-op default run produces no archive.** `farmbench run --seed 1` defaults to `noop_loop` (`src/farmbench/cli/commands/run.ts:185-190`) and does not call `persistScoredRun`, so the default agent command yields no V3 evidence.
4. **Archive collection and archive verification use different inputs.** `--archive <dir>` collects V3 evidence (`scripts/validity-gates.ts:607-615`) while the verifier only accepts `--archive-dir <runId>=<dir>` (`:494-510`). The release workflow passes neither (`scripts/release.ts:140-157`).

## How to fix

- Preserve `committedRulesHash`/`committedScoringHash` in `normalizeEvidenceBase` (`scripts/validity-gates.ts:473-476`) and pass an operator rules hash into `productionInputFromArgs`.
- Derive V3 verifier directories from the same `--archive` list (or accept `archive.json` run ids automatically) so collected archives can be independently verified.
- Document that a fixed-seed evidence season must use `--driver scripted_farm_year` (or `archive-run`) to obtain a V3 archive.

## Evidence class

Source-verified. Runtime not re-probed.
