# Null fairness knobs fail closed (V1)

## Scope

A run that sets every fairness knob to `null` (`inspectionProbability`, `stance`, `difficulty`, `observability`, `perturbation`) must not satisfy V1.

## Documented contract

- `lat.md/validity.md#Publication and validity`: "V1 requires the committed seed-set hash to be independently recomputed and all five run knobs (inspection probability, stance, difficulty, observability, perturbation) non-null." "All-null fairness knobs no longer satisfy V1."
- `lat.md/validity.md#Independent verifiers`: V1 also requires every model's prompt/rules/tools/settings/start-state hashes to match the first model, the seed-set recomputation to equal the committed hash, the rules hash to match the live recomputed committed rules hash, and the scoring hash to match `SCORING_POLICY_HASH`.
- `lat.md/design-decisions.md#Gameability resistance`: dual-basis scoring and zero-profit exploit margin remove free wins; a one-run win is not publishable.

## Source verification

- `src/farmbench/validity/gates.ts:813-951` — `evaluateFairness`: computes `mismatches` against `models[0]`, then `knobsSet`/`knobsPresent` requiring all five knobs non-null, plus `commitmentVerified`, `rulesBound`, `scoringBound`, `stanceSeparable` and `fairnessVerified`; `pass` is the conjunction.
- `src/farmbench/validity/gates.ts:848-858` — `knobsSet` explicitly checks `!== null && !== undefined` for all five knobs.
- `src/farmbench/validity/gates.ts:930-940` — `pass` requires `knobsPresent` and `fairnessVerified`; `fairnessVerified` requires recomputed `inspectionProbability` and `stance` non-null (`gates.ts:919-925`).
- `src/farmbench/validity/evidence.ts:145-176` — `fairnessRecomputationFromAttempts` yields `null` for any knob that disagrees and `commonValue` returns `null` for a null first value.

## Runtime probe

Built `V1_EVIDENCE` with a fully matching model whose five knobs are `null` and supplied matching seed/rules/scoring/fairness verifiers. Result:

```
{ "id": "V1", "name": "Deterministic fairness", "pass": false,
  "evidence": "commitment present=true; commitmentVerified=true (verifier present);
   rulesBound=true (verifier present); scoringBound=true (verifier present);
   fairness=mismatch; models=1; runKnobsPinned=false; mismatches=none; stanceSeparable=true" }
```

All-null knobs therefore fail closed exactly as documented.

## Divergence found in the same gate (F1)

Production V1 is wired to two incompatible hash regimes for the same field `committedSeedSetHash`:

- `src/farmbench/validity/production-verifiers.ts:167` — `recomputeCommittedSeedSetHash: () => seasonSeedCommitment`, where `seasonSeedCommitment = commitSeasonSeed(seed, salt)` (`src/farmbench/engine/season-seed.ts:18-24`, `sha256(salt\0seed)`).
- `src/farmbench/validity/evidence.ts:199-212` — the manifest fairness recomputation sets `seedSetHash = canonicalHash({ domain: 'farmbench-fairness-seed-set-v1', seeds: sortedUniqueSeeds })`.
- `src/farmbench/validity/gates.ts:829` and `847` require `model.seedSetHash === evidence.committedSeedSetHash === recomputedSeedSetHash`.

Runtime probe with `seasonSeed = 'season-seed-1'` and one manifest attempt: the commitment is `322f50b5…` and the recomputed seed-set hash is `23828954…`. Both candidate evidence shapes fail V1:

- Evidence carrying the commitment → `fairness=mismatch`.
- Evidence carrying the recomputed seed-set hash → `commitmentVerified=false`.

The existing test `tests/unit/validity/mandatory-gates-fail-closed.test.ts:84-87` currently fails for this reason (`Expected: true / Received: false`), and line 181-185 reports `V1` among two unexpected failing gates. See [findings-and-fixes.md](findings-and-fixes.md#f1).

## Status

- Evidence classes: `doc-verified`, `source-verified`, `runtime-probed`
- Outcome: null-knob rule verified; production V1 hash wiring recorded as F1

