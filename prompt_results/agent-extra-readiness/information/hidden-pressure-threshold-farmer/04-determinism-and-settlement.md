# Stages 7-8 — Determinism and settlement

## Stage 7: does `--seed 1` reproduce the same pressure and treatment decisions?

**Yes by construction.** `wildlifePressure` and `wildlifeObservation` are pure functions of
`(seed, clock, field)` addressed on the stateless `wildlife` stream
(`engine/wildlife.ts`; `core/rng.ts:94-104`). Controls and observations are stored in
bounded, invariant-checked field state (`engine/state/invariants-extra.ts:549-577`), and ids
are derived from a deterministic `uniquePrefixedId('WC'|'WS', taken)` over state order.
`controlEfficacy` is a pure function of install date and clock. Replaying seed 1 with the
same calls reproduces the same draws.

One caveat: `wildlifePressure` keys the draw on `clock.day` plus a phase coordinate that
includes `yearIndex`, so it is deterministic across years; but any code that calls it with a
different clock (e.g. `completedClock` at harvest vs `state.clock` in the status tool) uses a
different draw. `agronomy.ts:1693` passes `context.completedClock`, while tools pass
`state.clock`. On a harvest tick these should coincide; if not, the damage settled at
harvest would not equal the factor shown by `get_wildlife_status` for the same day.

## Stage 8: does threshold-driven treatment change yield and cash, not just a notice?

**Yield: yes.** `wildlifeFieldFactor` multiplies into `fieldPestQuality`
(`engine/agronomy.ts:1693`), which feeds harvest settlement. A species above its economic
threshold contributes damage unless a control reduces `remaining`; a control therefore
raises yield. **Cash: yes.** Installing a control debits `crop_protection` and credits cash
(`installWildlifeControl`), and higher yield changes sale proceeds.

**But the evidence is not assembled:** no fixed-seed test or probe shows the chain
scout → threshold → install → higher yield/cash. The parts are unit-tested in isolation.

## Economic result

The expected economics are plausible (control cost vs preventable loss), but no measured
payback is produced in this audit. **Runtime not re-probed**; no season was executed.

## Settlement note

Wildlife damage is applied through the ordinary harvest quality path, and controls are an
ordinary expense, so nothing here bypasses settlement. The hidden pressure is a legitimate
simulation input; the defect is that agent-facing reads can recover it.
