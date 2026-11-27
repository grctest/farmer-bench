# Type-contract hardening audit — index

Read-only audit of compile-time safety seams. Role: senior TypeScript engineer tightening types without changing runtime behavior. Nothing was edited.

## Evidence legend

- **source-verified** — checked against current source (paths/lines quoted).
- **runtime-probed** — command actually run; exit code quoted.

## Steps

1. [Find escapes](step-1-find-escapes.md) — `any`, `!`, casts, `@ts-*` directives.
2. [Classify the seam](step-2-classify-seam.md) — open bag vs closed key set.
3. [Normalize unknowns](step-3-normalize-unknowns.md) — `errorMessage` vs inline conversions.
4. [Narrow unions](step-4-narrow-unions.md) — envelopes and result codes.
5. [Add type guards](step-5-add-type-guards.md) — `Compile-time type contracts` coverage.
6. [Validation](step-6-validation.md) — `types`/`lint`/`check`/tests.

[Findings and exact fixes](findings-and-fixes.md).

## Verdict

**PARTIAL**: the strict compiler flags are real and `any` is absent from source, but one non-null assertion survives (`quotes.ts:569`), ~357 of 741 test files have no compile-time import guard, and ~33 call sites re-implement `errorMessage` inline. `bun run types` and `bun run lint` are green; `bun run check` is not (stale file-size baseline + runtime import cycle).
