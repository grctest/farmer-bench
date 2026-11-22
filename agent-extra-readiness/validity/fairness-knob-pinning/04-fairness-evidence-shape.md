# Stage 4 — Fairness evidence shape

## The record

`src/farmbench/validity/gates.ts:41-54` defines `FairnessModelEvidence`:

```
modelKey, seedSetHash, startStateHash, promptHash, rulesHash,
toolsHash, settingsHash, inspectionProbability, stance, difficulty,
observability, perturbation
```

Its own doc comment says: "Every knob that can change what the model sees or how the run advances is pinned... Null means the knob was unset." `src/farmbench/validity/disclosure.ts:106-119` defines a twin `FairnessSettingsInput` with the same 12 fields and the same null semantics.

`ValidityEvidence` (`gates.ts:146-161`) marks all nine sections optional with the comment "All sections are optional: missing evidence fails closed, never passes."

## The hole: equality is not pinning

`evaluateFairness` (`gates.ts:257-283`) checks only that every model's fields equal `models[0]` and that `seedSetHash === committedSeedSetHash` (plus optional verifier). It never rejects `null`. `assertFairnessSettings` (`disclosure.ts:133-149`) repeats the same equality-only logic.

Probe (`bun fairness-probe.ts`, public ops-validity barrel):

```
ALL_NULL_V1 {"id":"V1","name":"Deterministic fairness","pass":true,
 "evidence":"2 models share the committed seed set, start state, prompt, rules, tools,
 settings and run knobs (inspection, stance, difficulty, observability, perturbation)"}
ASSERT_NULL_KNOBS NO_THROW
```

Two models with `inspectionProbability: null`, `stance: null`, `difficulty: null`, `observability: null`, `perturbation: null` — i.e. every run knob unset — pass V1 and the assertion helper does not throw. The passing evidence string even claims the knobs were compared. The unit test `tests/unit/validity/validity-gates.test.ts:11-29` itself constructs a "V1 model evidence with every run knob pinned" fixture with `stance: null`, so the test suite encodes the same hole.

Hash fields are not validated either: `''` (empty string) is accepted for `startStateHash`/`promptHash`/`toolsHash`/`settingsHash`; only `committedSeedSetHash.length > 0` is checked (`gates.ts:280`). Two models can therefore share empty hashes and still pass.

## Coverage of the shape

- Present: seed, start state, prompt, rules, tools, settings, inspection, stance, difficulty, observability, perturbation.
- Absent (see stage 2): catalog hash, scoring policy hash, engine build, tool-schema version, prompt-template version, horizon, provider identity, calibration band revision. `catalogHash` in particular is a knob that changes every price in the model and is recorded in `ResultProvenance.catalogHash` (`season/attempt.ts:290`) but has no field here.

## Verdict / fix

- **Works:** the record enumerates exact values for the knobs it does name, and the fail-closed mechanics for *missing sections* are correct.
- **Broken:** null/empty values pass; the shape omits catalog/scoring/engine/calibration knobs; the twin assertion helper is dead code.
- **Fix:** in `evaluateFairness` (gates.ts:249-290) and `assertFairnessSettings` (disclosure.ts:122-150), validate each knob before comparison: hashes must be non-empty strings, `inspectionProbability` must be a finite number in `[0,1]`, and `stance`/`difficulty`/`observability`/`perturbation` must be members of their closed vocabularies (`runner/stance.ts`, `runner/difficulty.ts`, `runner/observability.ts`, `runner/perturbation.ts`). Add the missing hash fields listed above. Update the test fixture at `validity-gates.test.ts:11-29` to use non-null stance and add a regression test for the all-null case.
- **Evidence chain:** `validityReleaseReport` (gates.ts:238) → `evaluateValidityGates` (gates.ts:182) → `evaluateFairness` (gates.ts:249) → `ALL_NULL_V1 pass=true`; `assertFairnessSettings` (disclosure.ts:122) → `ASSERT_NULL_KNOBS NO_THROW`.
