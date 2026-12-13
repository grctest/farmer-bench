# Stage 1 — Perturbation contract

Does `applyPromptPerturbation` rewrite only prompt text and leave canonical state untouched?

**Yes.** `applyPromptPerturbation(prompt, id, rewordMap?)` takes and returns a string
(`runner/perturbation.ts:206-236`). It never receives state, a session or a catalog. For
`baseline` it returns the input unchanged. For other profiles it:

- renames tool names in the `Available tools:` line (`perturbation.ts:214-220`);
- prepends interface-variant lines for `reworded`, `reordered` and `units`;
- optionally applies a caller `rewordMap` (`rewordPromptText`, `perturbation.ts:196-204`).

## Live caller chain

`providers/prompt.ts#buildDayPrompt` calls it in `render` on the assembled prompt
(`providers/prompt.ts:665`), after the observation body is serialized. The result is used
only as prompt text. No other caller exists in `src`.

## Adjacent transforms

- `providerToolsForSession` renames native tool schema names and reorders schema
  properties (`providers/prompt.ts:1062-1081`) - this is the interface sent to the model,
  not state.
- `displayAreaFields` converts acre fields in the observation *view* to hectares for the
  `units` profile (`providers/prompt.ts:617-620`).
- Run provenance is stored out of band: `applyRunProvenanceToState` defines a
  non-enumerable `__farmbenchRunProvenance` property (`runner/run-provenance.ts:76`,
  `137-154`), explicitly so identical seed/actions keep the same canonical hash.

No perturbation value is written into hashed farm state by any of these.

## Caveat

`createRun({perturbationProfile})` *does* write the profile into `FarmState.runConfig`
(`engine/facade.ts:163-165`, `engine/run-config.ts#resolveRunConfig`), where it is part of
canonical state and validated by `engine/state/invariants-advanced-systems.ts`. The season
provider path does not pass it there (`season/attempt.ts:415-420`), and the CLI scripted
path uses out-of-band provenance, but a direct `createRun` caller can make the label
hash-visible. That is provenance, not a perturbed value leaking into farm state.

**Runtime not re-probed.**
