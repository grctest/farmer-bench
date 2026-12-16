# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that explicit flags are hash-neutral, or is the mechanic cosmetic?

## What works

- **source-verified** the resolved config is in every persisted state and snapshot, so an attempt's flags are auditable from the run store.
- **source-verified** `resolveRunConfig`/`resolveSpatialConfig` are pure functions of the selection, so the neutrality claim is checkable by replaying the same seed with and without explicit defaults.
- **committed-artifact** single-mode determinism is asserted at the state-hash-chain level (`tests/unit/consequence-single-mode-determinism.test.ts`).

## Gaps

- No committed test asserts the explicit-vs-implicit hash equality or the physics gating of `zonesEnabled`/`gridEnabled`; the flags' inertness is only visible by grep.
- `livestockDetail` is ignored silently.

## Fix

- Add: (a) hash equality for explicit defaults, (b) a test that `gridEnabled: false` either disables the grid tick or is not hashed, (c) a disclosure for an ignored `livestockDetail`.
