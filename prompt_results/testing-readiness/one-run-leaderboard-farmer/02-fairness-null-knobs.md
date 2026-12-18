# Fairness knobs and V1

## Intent

`lat.md/validity.md#Publication and validity`: V1 requires an independently
recomputed seed-set commitment and all five run knobs (inspection probability,
stance, difficulty, observability, perturbation) non-null; "All-null fairness
knobs no longer satisfy V1". `lat.md/design-decisions.md#Gameability
resistance`: a board must be comparable across models.

## Current implementation

`src/farmbench/validity/gates.ts#evaluateFairness` (`gates.ts:713-835`):

- Cross-model equality of seed-set, start-state, prompt, rules, tools, settings
  hashes and of the five knobs (`727-740`).
- `knobsSet` rejects `null`/`undefined` for every knob, and `knobsPresent`
  requires a non-empty model list with all knobs set (`748-759`).
- Seed commitment must be non-empty and equal the independently recomputed
  hash (`741-747`).
- Rules and scoring hashes must be bound to recomputed committed values
  (`760-781`).
- The optional stance-separability report must be separable when supplied
  (`782-787`).
- `verifyFairness` must return a non-empty model set of the same length whose
  per-model seed set, inspection probability and stance agree, with one seed
  set, one inspection probability and one stance across the set and no nulls
  (`788-810`).
- `pass` requires every one of the above (`819-828`); the evidence string names
  each failing term.

`src/farmbench/validity/publish-gate.ts#fairnessAttemptsFromManifest`
(`publish-gate.ts:267-338`) turns a season manifest or attempts array into the
verifier input: it checks attempt content hashes and the archive seal for a
bundle, requires `modelKey` and `seed`, rejects a non-finite
`inspectionProbability` or an empty `stance`, and passes absent knobs through as
absent - they later become `null` at recomputation and fail V1.

## Runtime probe

With one model carrying `inspectionProbability: null`, `stance: null`,
`difficulty: null`, `observability: null`, `perturbation: null` and an empty
seed-set hash:

- V1 **failed**, evidence:
  `commitment present=false; commitmentVerified=false (verifier present);
  rulesBound=false (verifier present); scoringBound=false (verifier present);
  fairness=unavailable; models=1; runKnobsPinned=false; ...`.
- `evaluatePublicationGate` returned `allowed: false`.

`runtime-probed`. All-null knobs cannot satisfy V1 even when the rest of the
evidence is otherwise shaped correctly.

## Assessment

- All-null knobs fail V1: **holds**.
- A null knob hidden behind a manifest is caught: **holds** by source - absent
  manifest knobs produce nulls in the recomputation and `fairnessVerified`
  rejects nulls (`gates.ts:808-810`).
- A mismatched seed commitment fails V1: **holds** by source and by the probe's
  `commitmentVerified=false`.
