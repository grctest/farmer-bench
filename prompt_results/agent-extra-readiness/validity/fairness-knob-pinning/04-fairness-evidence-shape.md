# 04 — Fairness evidence shape

## Question

Trace the fairness evidence record; does it enumerate knobs with exact pinned values?

## Shape

`src/farmbench/validity/gates.ts#FairnessModelEvidence` (line 60):

```
modelKey, seedSetHash, startStateHash, promptHash, rulesHash, toolsHash,
settingsHash, inspectionProbability, stance, difficulty, observability,
perturbation
```

`src/farmbench/validity/gates.ts#evaluateFairness` (line 813) enforces:

1. every model's 6 hashes match `models[0]`'s (`mismatches`);
2. the 5 scalar knobs are non-null on every model (`knobsPresent`);
3. `committedSeedSetHash` equals `recomputeCommittedSeedSetHash()`;
4. `committedRulesHash` is non-empty and equals `recomputeCommittedRulesHash()` and every model's `rulesHash`;
5. `committedScoringHash` is non-empty and equals `recomputeCommittedScoringHash()`;
6. `stanceSeparable === true`;
7. `verifyFairness()` recomputes `seedSetHash` and the 5 knobs per model and they match.

There is **no** emptiness check on `startStateHash`, `promptHash`, `toolsHash` or `settingsHash`, and no recomputation of them.

## Runtime probes (seed 1)

`probes/probe-fairness-gate.seed1.ts` → `probes/probe-fairness-gate.seed1.out`:

| Case | V1 pass |
|---|---|
| complete, consistent V1 with matching verifiers | `true` |
| all four pin hashes set to `""` | **`true`** |
| `startStateHash` fabricated to a value the verifier never sees | **`true`** |
| one knob unset (`observability: null`) | `false` (`runKnobsPinned=false`) |
| second model with a different `settingsHash` | `false` (`mismatches=model-b`) |
| no verifiers | `false` (`fairness=verifier missing`) |
| `v1` section omitted | `false` (`required evidence was not supplied`) |

`probes/probe-v1-production-commitment.seed1.ts`:

| Case | V1 evidence |
|---|---|
| model `seedSetHash` = `commitSeasonSeed('1')` = `2215e8…` | `commitmentVerified=true; fairness=mismatch; mismatches=none` |
| model `seedSetHash` = fairness-domain hash `0c6ca7…` | `commitmentVerified=true; fairness=match; mismatches=model-a` |

Both fail. `recomputeCommittedSeedSetHash` returns `commitSeasonSeed(seasonSeed)` (`src/farmbench/validity/production-verifiers.ts:167`, `src/farmbench/engine/season-seed.ts#commitSeasonSeed`), while `fairnessRecomputationFromAttempts` returns `canonicalHash({domain:'farmbench-fairness-seed-set-v1', seeds})` (`src/farmbench/validity/evidence.ts:207-210`). No model value can satisfy both comparisons.

## What works

- The record is strongly typed and every scalar run knob is required to be non-null and identical across models.
- The five scalar run knobs are independently recomputed from the attempts manifest.
- A missing record fails closed.

## What is broken or missing

- **F1:** The seed-set commitment domain and the manifest-recomputed seed-set hash are different values, so V1 is unsatisfiable with production verifiers.
- **F2:** Four "pin" hashes are never computed or required to be non-empty; they are equality-only fields that can be fabricated or blank.
- **F3:** No `catalogHash` in the record.
- `assertFairnessSettings` (`src/farmbench/validity/disclosure.ts:229`) uses the same equality-only comparison and accepts empty pin hashes (`runtime-probed`).

## Fixes

- Make `seedSetHash` compare only against the fairness-domain recomputation, and make `committedSeedSetHash` a separate season-seed commitment check (or compute the commitment with the same domain function).
- Compute `startStateHash` from `stateHash(state)` at opening, `promptHash` from the canonical prompt template, `toolsHash` from `exportToolSchemas()` and `settingsHash` from `canonicalModelSettingsJson`.
- Add a non-empty check for all four hashes and require the verifier to recompute them; add `catalogHash` to the record and compare it.

## Status

- Evidence class: `runtime-probed` (seed 1) + `source-verified`
- Outcome: record enumerates knobs but does not verify four of them, and cannot pass on the production path

