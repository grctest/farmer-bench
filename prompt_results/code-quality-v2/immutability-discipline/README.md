# Immutability discipline audit — index

Read-only audit of `FarmState` mutation discipline and identity-keyed caches. Role: senior engineer enforcing immutable state updates. Nothing was edited.

## Evidence legend

- **source-verified** — checked against current code/docs.
- **runtime-probed** — command actually run; exit code quoted.

## Steps

1. [Find mutations](step-1-find-mutations.md) — assignments, `push`/`splice`, nested writes.
2. [Return new state](step-2-return-new-state.md) — spread/map patterns and rollback seam.
3. [Preserve canonical shape](step-3-preserve-canonical-shape.md) — absent keys, no `undefined`.
4. [Keep order stable](step-4-keep-order-stable.md) — field/array order and hash order.
5. [Verify cache safety](step-5-verify-cache-safety.md) — `snapshot`/`navSnapshot`/dispatcher caches.
6. [Validation](step-6-validation.md) — `check`, golden, reference, invariant tests.

[Findings and exact fixes](findings-and-fixes.md).

## Verdict

**PASS with a cache-fragility note**: no in-place mutation of `FarmState` fields was found by source scan, the immutability tests are green, and canonical omission/ordering are source-verified. Two documentation/seam findings remain: `snapshot()` caches only NAV (not the full snapshot as prose implies), and the dispatcher's identity-keyed subtree hash cache would miss a nested in-place mutation — correctness currently depends on the immutability convention.
