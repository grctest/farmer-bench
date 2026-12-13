# Stage 4 - Fairness evidence shape

Trace the fairness evidence record; does it enumerate knobs with exact pinned values?

## Intended contract

`lat.md/validity.md#Independent verifiers` (V1): "Concretely, V1 calls the seed-set recomputation and requires it to equal the committed hash, with every model's prompt, rules, tools, settings and start-state hashes matching the first model and all five run knobs set rather than null."

## What works

`src/farmbench/validity/gates.ts#evaluateFairness` (`:654-743`) implements exactly that shape:

- Per-model mismatches against `models[0]` for seed set, start state, prompt, rules, tools, settings, inspection, stance, difficulty, observability and perturbation (`:666-680`).
- `knobsSet` rejects null/undefined for all five run knobs (`:688-699`), and `knobsPresent` requires a non-empty model list (`:699`).
- `commitmentVerified` requires a non-null recomputed commitment equal to the committed hash (`:681-687`).
- `rulesBound` requires a committed rules hash, a matching recomputation and every model's rules hash to equal it (`:710-716`); `scoringBound` requires a matching recomputed scoring hash (`:717-721`).
- `pass` requires a non-empty commitment, at least one model, zero mismatches, all knobs set and all four bindings (`:728-736`).

## What is broken or missing for an agent

1. **One model is enough.** `models.length > 0` (`:699,730`) accepts a single row. Nothing ties the list to the models that actually ran the season, so an operator can attest one model and omit divergent others.
2. **No duplicate/identity checks.** `modelKey` is not required to be unique or non-empty; two identical rows pass.
3. **The "first model" is the reference, not a canonical baseline.** If `models[0]` is the divergent one, mismatch reporting blames the others (evidence string at `:741`).
4. **The exact pinned values are not checked for plausibility.** `inspectionProbability` only needs to be non-null; it is not bounded to [0,1] in V1 (the scenario parser bounds it elsewhere, `src/farmbench/runner/scenario-library.ts:689-695`), and stance/difficulty/observability are arbitrary strings rather than members of the published unions.
5. **The seed commitment is single-seed** (stage 3), so "seed set" equality does not prove a shared multi-seed set.
6. **`stanceSeparability` is optional and passes when absent** (`:722-727`): a stance label can be pinned with no proof that stances are distinguishable.

## How to fix

- Require `models.length` to equal the season's model count and each `modelKey` to be unique and non-empty.
- Validate `inspectionProbability` in [0,1], `stance`/`difficulty`/`observability`/`perturbation` against their published unions (imported from the runner modules).
- Commit to the sorted seed set, not one seed.
- Make `stanceSeparability` required, or fail V1 when it is absent.

## Evidence class

Source-verified. Runtime not re-probed.
