# Step 1 — Find escapes

The escape scan is nearly clean: one non-null assertion survives, and there are no `any` type declarations, `@ts-ignore`, or `@ts-expect-error` comments in `src/`.

## Evidence

- **source-verified:** `src/farmbench/tools/registry/quotes.ts:566-569` contains the only non-null assertion found in `src/`:
  ```
  const lots =
    lotFor(state, input) === undefined
      ? state.inventory
      : [lotFor(state, input)!];
  ```
  `lotFor` returns `{…} | undefined`, so the assertion is unnecessary and the helper is called twice.
- **runtime-probed:** grep over `src/**/*.ts` for `)!`, `]!`, `word!.` found 1 match; grep for `(: any\b|as any\b|<any>)` found 0 type-level `any` (only prose in comments); grep for `@ts-ignore|@ts-expect-error` in `src/` found 0. The only `@ts-expect-error` in the repo is a deliberate one in `tests/unit/core/ids.test.ts:33`.
- **source-verified:** `tsconfig.json` enables `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitReturns`, `noUnusedLocals`, `noUnusedParameters`, `noPropertyAccessFromIndexSignature`, `noFallthroughCasesInSwitch`, `verbatimModuleSyntax`, `erasableSyntaxOnly`.
- **runtime-probed:** `bun run types` (`tsc --noEmit`) EXIT=0.

## Proposed work

Narrow the single assertion into a local variable (Y1 in [findings-and-fixes.md](findings-and-fixes.md)).
