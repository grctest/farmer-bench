# Stage 7 — Determinism

## Contract from the docs

- `lat.md/design-decisions.md#Determinism first`: "Every stochastic path is
  seed-addressed… replays are bit-identical"; `uniform` is stateless and keyed
  by `(seed, stream, day, phase, index)`.
- `lat.md/precision-agronomy.md#Vertebrate pests#Seeded pressure`: "Pressure
  draws are stream-addressed and seasonal, so every seed addresses its own
  isolated vertebrate field before any noise or control math applies."

## Code path verified (live-caller chain)

- `scout_wildlife` passes `context.seed` (the session seed,
  `src/farmbench/runner/dispatcher.ts:665`) into `wildlifeObservation` and
  `recordWildlifeObservation`.
- `get_wildlife_status` and the observation tail pass the same seed into
  `wildlifeFieldFactor`.
- `wildlifePressure` and `wildlifeObservation` build their own phase
  coordinate from `(yearIndex, phase-kind, field.id)` and use `uniform`, whose
  only mutable state is a memoized prefix cache that is byte-identical.

## What works (seed 1 evidence, `probes/probe-06-determinism.seed1.out`)

Two fresh `createSession` runs of the same fixed-seed sequence
(`scout_wildlife` → `get_wildlife_status` → `install_wildlife_control` →
`get_wildlife_status` at day 120 on F-001 corn) produced identical results:

- hidden truth `{deer 0.37, goose 0.93, crow 0.05, vole 0.05, rabbit 0}`
  both times (`truthIdentical: true`);
- noisy scout values `{deer 0.59, goose 1, crow 0, vole 0.06, rabbit 0}`
  (`scoutValuesIdentical: true`);
- recommendations list and `treat` flags identical
  (`recommendationsIdentical: true`);
- `install_wildlife_control` `OK` and post-control factor `0.975`
  (`factorAfterIdentical: true`).

A second seed (`'2'`) diverges on every value (`seed2DivergesFromSeed1: true`):
truth `{deer 0.09, goose 0.97, crow 0.19, vole 0.01, rabbit 0}`, scout
`{deer 0.32, goose 0.8, crow 0.39, vole 0.03, rabbit 0}`, and the deer-fence
recommendation flips to `false`.

## What is broken or missing

- Determinism itself is correct. The only nondeterminism-shaped risk is that
  the hidden-truth fallback (F-01/F-02) is also deterministic, which means a
  leaked hidden draw is replayable and therefore reproducible by the agent
  across seeds.
- No determinism regression test asserts the wildlife sequence end-to-end; the
  unit test `tests/unit/engine/wildlife.test.ts` covers `wildlifePressure`
  replay, and `tests/unit/consequence-single-mode-determinism.test.ts` covers
  other domains.

## Fixes

- Add a fixed-seed regression asserting the `scout_wildlife` → status →
  install sequence is byte-identical on replay and that a second seed diverges.
