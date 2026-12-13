# Stage 3 - Evidence assembly

Is each fairness-relevant knob backed by a pinned evidence section, or left implicit?

## Intended contract

`lat.md/validity-evidence.md#Automated evidence assembly`: `buildValidityEvidence` maps supplied inputs onto v1-v13 keys and omits absent sections; `collectAutomatedValidityEvidence` auto-fills only the deterministic V6/V7/V9 sections; externally derived V1-V5/V8 remain opt-in.

## What works

- `buildValidityEvidence` (`src/farmbench/validity/evidence.ts:109-178`) carries a supplied V1 section (seed hash, models, optional rules/scoring hashes) without inventing values.
- `normalizeEvidenceInput` (`evidence.ts:253-351`) reads `v1` from nested or flat input and preserves `committedRulesHash`/`committedScoringHash` (`:297-308`).
- `collectAutomatedValidityEvidence` (`evidence.ts:414-462`) never fabricates V1; it collects exploits, dominance, coverage and security only.
- The production verifier recomputes the seed commitment from the operator-held seed (`src/farmbench/validity/production-verifiers.ts:68-74,99`) and `productionVerifiersSatisfied` re-verifies it with `verifySeasonSeed` (`:179-186,125-127`).

## What is broken or missing for an agent

1. **There is no fairness evidence producer.** Searching the repository for writers of `startStateHash`, `promptHash`, `toolsHash` or `settingsHash` finds only the gate and its mirror in `disclosure.ts`; no season, runner or script computes them. The entire V1 record is hand-authored JSON.
2. **The seed commitment is not a set commitment.** `commitSeasonSeed(seed, salt)` hashes one string (`src/farmbench/engine/season-seed.ts:24-29`), yet the evidence field is `seedSetHash` (`gates.ts:53`). A season with many seeds per model is represented by one operator seed.
3. **`assertFairnessSettings` is dead.** `src/farmbench/validity/disclosure.ts:223-251` is exported but has no caller in `src/`, `scripts/` or `tests/` (only its definition matches). It is also weaker than the gate: it compares models to each other and accepts all-null knobs, while V1 requires knobs to be set.
4. **The release `--base` path drops V1 rules/scoring hashes** (`scripts/validity-gates.ts:473-476`), so assembled evidence can never satisfy V1's rules binding (see the publication-gate audit, PG-02).

## How to fix

- Add a `collectFairnessEvidence(seasonManifest)` that reads each attempt's `promptTemplateHash`, `modelSettings`, `stance`, `inspectionProbability` and run provenance and emits `FairnessModelEvidence` rows.
- Commit to the full seed set: `commitSeasonSeed(canonicalHash(sortedSeeds), salt)` or a dedicated set commitment.
- Either call `assertFairnessSettings` from evidence assembly or delete it.
- Preserve V1 rules/scoring hashes in `normalizeEvidenceBase`.

## Evidence class

Source-verified. Runtime not re-probed.
