# Stage 4 — Observation shape

## Question

Trace `adviceObservation`: exactly which fields are published (accuracy, bias, absolute error) and which are concealed?

## Intended contract (docs)

`lat.md/information-programs.md#Advice and rumours` (line 11) states that the published form of `adviceObservation` omits the engine's hidden `truth` field "so paid advice cannot reveal ground truth for free". `lat.md/providers.md#Fidelity and perturbation` (lines 25–29) says observability and perturbation change what the model sees, never canonical state.

## What works

- The literal claim holds at the field-name level. `AdviceObservation` (`src/farmbench/engine/info-network.ts:266-281`) declares `sourceId, kind, value, truth, error, accuracy, bias, conflictOfInterest`. The handler destructures `truth` away at `src/farmbench/tools/registry/info-advice.ts:185-186` and publishes the rest at `:250`.
- Fixed-seed probe: every published `observation` object had exactly these seven keys — `accuracy, bias, conflictOfInterest, error, kind, sourceId, value` — and **no** `truth` key. Aggregate `literalTruthKeyHits: 0` across 24 paid reads; the free read also had `freeReadHasTruthKey: false`.
- The concealed value is not written into any other published field of the tool result (cost, lag, fidelity, timestamps, all come from source metadata or state that the tool is allowed to expose).

## What is broken or missing for an AI agent

- **`error` is a deterministic function of the concealed `truth`.** `adviceObservation` computes `error = round100(|value - truth|)` (`:312`). Publishing it alongside `value` reintroduces `truth` algebraically; the type-level omission is cosmetic. This is the root defect, quantified in [stage 5](05-error-reconstruction.md).
- **`AdviceObservation` itself is public.** The truth-bearing interface is re-exported by `src/farmbench/public/engine-misc.ts:71` and `src/farmbench/public/engine.ts:15`, and the function appears in `api-manifest.json:224`. Redaction exists only because one caller manually strips a field; any direct public call to `adviceObservation` returns `truth` in plain text.
- The same test that exercises the tool codifies the leak: `tests/unit/tools/information-economy.test.ts:100-112` types `observation: { accuracy: number; error: number }` and asserts on `error`, but nothing asserts that truth is not reconstructable.
- `observationFidelity` and `lagDays` (tool result fields) plus published `accuracy` and `bias` give an agent the noise bounds of `adviceObservation`'s formula (`:302-306`), which further narrows the candidate set even if `error` were coarsened.

## Fix

1. Make the engine function return only publishable fields (see [findings F1/F2](../findings-and-fixes.md)): remove `error` from `AdviceObservation`, or split into an internal type that carries `truth`/`error` and a public type that does not.
2. Stop exporting the truth-bearing type from `src/farmbench/public/engine-misc.ts` and `engine.ts`; regenerate `src/farmbench/api-manifest.json`.
3. Replace the unit test's `observation.error` contract with an assertion that no published field is an injective function of the hidden truth.

## Evidence citations

`lat.md/information-programs.md#Advice and rumours:11`; `src/farmbench/engine/info-network.ts#AdviceObservation:266-281`, `#adviceObservation:290-317` (error at :312); `src/farmbench/tools/registry/info-advice.ts:184-186,236-251`; `src/farmbench/public/engine-misc.ts:71`, `engine.ts:15`, `api-manifest.json:224`; `tests/unit/tools/information-economy.test.ts:100-112`; `probes/out-advice-leak.json` fields `reconResults[*].observationKeys`, `literalTruthKeyHits`.
