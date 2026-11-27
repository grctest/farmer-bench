# Step 1 — Find escapes

Scan `src/` and `tests/` for `any`, non-null assertions, `as` casts, and `@ts-ignore`/`@ts-expect-error`.

## Runtime-probed counts (source-verified by grep)

- Explicit `any` types (`:\s*any`, `<any>`, `as any`, `any[]`) in `src/`: **0**. The four grep hits are English prose (`src/farmbench/engine/grazing.ts:11`, `postharvest.ts:259`, `tools/registry-work-order-activation.ts:373`, `validity/calibration.ts:41`). In `tests/`: **0** type uses; one prose hit (`tests/property/engine/transaction-friction.test.ts:33`).
- `@ts-ignore` in `src`/`tests`/`scripts`: **0**. `@ts-expect-error`: **1**, `tests/unit/core/ids.test.ts:33` — deliberate negative type test ("A field ID cannot be used where a machine ID is required"), not an escape hatch.
- Non-null assertions: `)!` → **1** (`src/farmbench/tools/registry/quotes.ts:569`); `]!` → 0; `word!.` → 0.

## Source-verified detail

`src/farmbench/tools/registry/quotes.ts:99-104`: `lotFor(state, input)` returns `undefined` or a found lot. At line 565-568 the handler calls it twice and asserts the second call non-null:

```
const lots =
  lotFor(state, input) === undefined
    ? state.inventory
    : [lotFor(state, input)!];
```

No `any` widening was needed anywhere in `src/`, so the project's `strict: true` + `noUncheckedIndexedAccess` + `exactOptionalPropertyTypes` configuration (`tsconfig.json:8-16`) is doing its job.

## Proposed fixes

F1 (single non-null assertion) in [findings-and-fixes.md](findings-and-fixes.md). No `as` cast was found that needs replacement on the strength of evidence alone.
