# Stage 4 - Fairness evidence shape

Docs read: `lat.md/validity.md#Publication and validity`, `lat.md/validity-evidence.md#Capabilities and disclosure`, `lat.md/design-decisions.md#Evidence over claims`.

## Contract

`src/farmbench/validity/gates.ts#FairnessModelEvidence` is the per-model record:

```ts
modelKey, seedSetHash, startStateHash, promptHash, rulesHash, toolsHash,
settingsHash, inspectionProbability, stance, difficulty, observability, perturbation
```

`src/farmbench/validity/gates.ts#ValidityEvidence.v1` wraps `committedSeedSetHash`, the model list, and optional `committedRulesHash`/`committedScoringHash`. Every section is optional in the type; missing evidence must fail closed. `src/farmbench/validity/disclosure.ts#FairnessSettingsInput` mirrors the same fields for the doc-named `assertFairnessSettings` check.

## How V1 actually decides (`src/farmbench/validity/gates.ts#evaluateFairness`, lines 713-835)

- `mismatches`: every model is compared with `models[0]` on all six hashes and all five knobs.
- `commitmentVerified`: `recomputeCommittedSeedSetHash()` must equal `evidence.committedSeedSetHash`. In production the hook is `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` line 139, returning `commitSeasonSeed(seed, salt)`.
- `knobsPresent`: every model must have all five knobs non-null.
- `rulesBound`: `committedRulesHash` non-empty, equal to `recomputeCommittedRulesHash()` (production: the operator's `--rules-hash`, line 146), and equal to every model's `rulesHash`.
- `scoringBound`: `committedScoringHash` equals `recomputeCommittedScoringHash()` (production: the live `SCORING_POLICY_HASH`, line 147).
- `stanceSeparable`: `undefined` is treated as pass.
- `fairnessVerified`: the `verifyFairness()` recomputation must have the same number of models, match each model on `inspectionProbability` and `stance`, and be internally consistent on seed set/inspection/stance.
- `pass` requires all of the above plus `committedSeedSetHash.length > 0` and `models.length > 0`.

## What works

- All-null knobs fail: `knobsPresent` is false (asserted by `tests/unit/validity/validity-gates.test.ts` "V1 rejects models with every fairness knob unset").
- Divergent knobs fail the gate, which is what `lat.md/validity.md` promises.
- A missing `v1` section yields `{ pass: false, evidence: 'required evidence was not supplied' }` through `missing()`.
- A missing fairness verifier fails V1 (`tests/unit/validity/mandatory-gates-fail-closed.test.ts` "a mandatory gate without its verifier blocks publication").
- `committedScoringHash` is genuinely recomputed against the live scoring constant.

## What is broken

1. **The seed-set recomputation is disconnected from the commitment** (F-02). `verifyFairness()` returns `src/farmbench/validity/evidence.ts#fairnessRecomputationFromAttempts`, whose `seedSetHash` is `canonicalHash({domain:'farmbench-fairness-seed-set-v1', seeds:[...]})`. `evaluateFairness` never compares it with `evidence.committedSeedSetHash`; it only requires all recomputed models to agree with each other. The repo's own fixture proves the hole: `tests/unit/validity/mandatory-gates-fail-closed.test.ts` commits `commitSeasonSeed('mandatory-gates-season-seed')` while its attempts are seeded `'seed-1'`/`'seed-2'`, and expects V1 to pass.
2. **Four of six model hashes are not required at runtime** (F-03). `mismatches` compares `undefined === undefined` as equal, and `knobsSet` checks only the five knobs. There is no runtime schema for `ValidityEvidence` (grep finds no `ValidityEvidenceSchema`), and `src/farmbench/validity/evidence.ts#normalizeEvidenceInput` only checks that `v1` is an object. A model entry with `modelKey`, `seedSetHash`, `rulesHash` and the five knobs passes with no `startStateHash`, `promptHash`, `toolsHash` or `settingsHash`.
3. **Three of five knobs are attested, not recomputed** (F-04). `difficulty`, `observability` and `perturbation` are only compared across hand-supplied models. The production `FairnessRecomputation` carries only `seedSetHash`, `inspectionProbability` and `stance`.
4. **Stance separability defaults to pass** (F-12). `stanceSeparability === undefined || separable === true` means an absent report is green, and `buildStanceSeparabilityReport` has no production caller.
5. **The model key is not unique across providers** (F-15). `FairnessModelEvidence` has no `provider` field, while the leaderboard keys on provider + model.
6. **Malformed v1 evidence crashes rather than failing the gate** (F-16): `models.filter` on a non-array or `committedSeedSetHash.length` on `undefined` throws out of the gate; the CLI catches it as a validity error (exit 2), not as a red V1 result.

## Fixes

See `findings-and-fixes.md` F-02, F-03, F-04, F-12, F-15, F-16. The core fix is to derive `FairnessModelEvidence` from the sealed `AttemptManifest` (`runConfigIdentity`, `modelSettings`, `promptTemplateHash`, `provider`, `seed`) and make `FairnessRecomputation` carry every field V1 claims to pin.
