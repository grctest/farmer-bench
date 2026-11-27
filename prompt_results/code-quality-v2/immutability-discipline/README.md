# Immutability discipline — analysis-only audit (index)

Read-only audit of FarmBench's `FarmState` immutability against
`code-quality-prompts/13-immutability-discipline.md`. This folder contains
analysis documents only. **No repository file was modified.** Every proposed
change is described as text in [findings-and-fixes.md](findings-and-fixes.md).

## Scope and method

- Output root: `code-quality-v2/immutability-discipline/` (not `code-quality/`).
- Method: source-verified reading with `Read`, `Grep`, `Glob`, and `lat_*` lookups
  only. No `bun`, tests, golden/reference checks, benchmarks, or `lat check` were
  run, per operator instruction (see [step 6](step-6-validation.md)).
- Prior audit at `code-quality/immutability-discipline/` was consulted only as a
  light cross-check; conclusions below come from fresh reads of current source.
- Design grounding: `lat.md/design-decisions.md#Immutable state`,
  `lat.md/state-model.md`, `lat.md/state-seams.md`, `lat.md/invariants.md`,
  `lat.md/simulation.md#Farm state and invariants`, plus `README.md` and
  `CONTRIBUTING.md`.

## Documents (one per prompt step 3)

1. [step-1-find-mutations.md](step-1-find-mutations.md) — locate in-place writes into state.
2. [step-2-return-new-state.md](step-2-return-new-state.md) — trace rebind-to-new-state paths.
3. [step-3-preserve-canonical-shape.md](step-3-preserve-canonical-shape.md) — absent-key omission / no `undefined` keys.
4. [step-4-keep-order-stable.md](step-4-keep-order-stable.md) — key/array order stability for hashing and prompts.
5. [step-5-verify-cache-safety.md](step-5-verify-cache-safety.md) — identity-keyed caches and shared references.
6. [step-6-validation.md](step-6-validation.md) — validation posture (commands intentionally skipped).

## Bottom line

Current source shows **no in-place mutation of `FarmState` across tick
boundaries**. The prior audit's `undefined`-key defects are fixed and regression
tests now cover them. The remaining gaps are defensive: immutability is
enforced by convention only (no runtime freeze), two read APIs expose a shared
mutable clock reference, and mutation-detection tests cover only the tick path.
See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings
and exact proposed fixes.
