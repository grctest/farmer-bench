# 03 — Evidence assembly

## Question

Is each fairness-relevant knob backed by a pinned evidence section, or left implicit?

## Contract traced

- `src/farmbench/validity/evidence.ts#buildValidityEvidence` (line 117) builds a `ValidityEvidence` from explicit inputs; `v1` is produced only when both `committedSeedSetHash` and `models` are supplied.
- `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence` (line 471) auto-fills V6 (`collectExploitSuiteEvidence`), V7 (`collectDominanceEvidence`), V9 (`capabilityEnforcementReport`) and V13 (`collectCoverageEvidence`); it does **not** build V1.
- `scripts/validity-gates.ts#runCollection` (line 604) composes `collectAutomatedValidityEvidence` with `--base` sections; V1 can only arrive via `--base`.
- `src/farmbench/season/reports.ts#collectSeasonEvidence` (line 508) returns only `archives` (V3), `exploits` (V6) and `dominance` (V7).
- `src/farmbench/validity/publish-gate.ts#fairnessAttemptsFromManifest` (line 524) maps an attempts manifest to `FairnessAttemptInput[]` for the `verifyFairness` recomputation, but there is no helper from that manifest to `FairnessModelEvidence[]`.
- `src/farmbench/season/manifests.ts#SCORED_ATTEMPT_FIELDS` already persists `stance`, `inspectionProbability`, `runConfigIdentity`, `modelSettings` and `promptTemplateHash`.

## Observed result

- `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` (line 86) with `--attempts` builds the recomputation verifier, but the submitted evidence's `v1.models` still comes from the evidence JSON. With no `v1` in the file, V1 is `required evidence was not supplied`.
- `probes/probe-publish-envelope.seed1.ts` produced the minimal evidence file from seed-1 state by hand; no library function produced it.
- A mock season run on seed 1 (`farmbench season --provider mock --model mock-1 --seed 1 --runs 1 --days 3`) wrote an attempt manifest containing `stance`, `inspectionProbability`, `runConfigIdentity` and `promptTemplateHash`, but no V1 section is written by the season path.

## What works

- The underlying attempt manifest already records the fact base for fairness: stance, inspection probability, difficulty, observability, perturbation, catalog hash, scoring hash, rules hash, model settings, prompt template hash.
- The `verifyFairness` hook recomputes the five run knobs and the seed set from that manifest.

## What is broken or missing

- **There is no collector or mapper that turns a season or run into V1 fairness evidence.** A fixed-seed season therefore produces *no* fairness evidence at all; every submission must hand-author `FairnessModelEvidence` (including the four hashes).
- Because the four hashes have no producer (see 04/05), the evidence "assembly" for those pins is impossible to do honestly from live artifacts.
- The `catalogHash` present on `runConfigIdentity` is never mapped into V1.

## Fixes

- Add `collectFairnessEvidence(attempts)` that maps `AttemptManifest[]` to `{ committedSeedSetHash, models, committedRulesHash, committedScoringHash }`, computing `startStateHash`, `promptHash`, `toolsHash`, `settingsHash` from the manifest and the run config.
- Call it from `collectAutomatedValidityEvidence` and from the season publication path (`src/farmbench/season/cli.ts` around line 298) so the manifest is the source of truth, not a hand-authored file.
- Persist the four hashes on `AttemptManifest` (`SCORED_ATTEMPT_FIELDS`) so they are recomputable.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1)
- Outcome: fairness evidence is manual and partial — finding F6

