# Findings and fixes — type-contract hardening

Severity-ranked, proposals only. No repository file was changed.

## F1 — MEDIUM — surviving non-null assertion in `get_lot_provenance`

**Evidence (source-verified):** `src/farmbench/tools/registry/quotes.ts:565-568` calls `lotFor(state, input)` twice and asserts the second result non-null:

```
const lots =
  lotFor(state, input) === undefined
    ? state.inventory
    : [lotFor(state, input)!];
```

`lotFor` (`quotes.ts:99-104`) returns `{…} | undefined`, so a local variable narrows it. This is the only non-null assertion found in `src/` by the grep patterns `)!`, `]!`, `word!.`; no `any` type and no `@ts-ignore` were found. `lat.md/design-decisions.md:87` says open bags must use `typeof`/`??` guards, never a non-null assertion.

**Exact fix:** in `src/farmbench/tools/registry/quotes.ts`, replace lines 565-568 with:

```
const lot = lotFor(state, input);
const lots = lot === undefined ? state.inventory : [lot];
```

This also removes the duplicate `lotFor` call. Runtime output is identical (already-documented fallback to all inventory rows when no `lotId` resolves). Re-run `bun run types` and `bun test tests/unit/tools/registry-schemas.test.ts`.

## F2 — MEDIUM — `errorMessage` is not the single extractor in practice

**Evidence (source-verified):** `src/farmbench/core/errors.ts:172-180` defines the audited extractor; `src/farmbench/tools/tool-codes.ts:942` and `core/errors.ts:184` use it. But **33** other `src/` sites re-implement `error instanceof Error ? error.message : String(error)` inline — notably `src/farmbench/season/orchestration.ts:290,377,531` (harness-failure evidence) and `src/farmbench/providers/session.ts:284,401,442,452,639,695,713` (transcript/telemetry evidence). `lat.md/error-model.md:53` calls `errorMessage` the single shared conversion.

**Exact fix:** import `errorMessage` from `src/farmbench/core/errors.ts` in each listed file and replace the inline ternary. Start with the seven `providers/session.ts` sites and three `season/orchestration.ts` sites because they feed attempt manifests; then the CLI/validity/engine sites. No exception is needed — `errorMessage` has the same semantics for `Error` and non-`Error` values today.

## F3 — HIGH — compile-time import guards absent from 357 test files

**Evidence (runtime-probed):** 741 `*.test.ts` files; 384 reference `expect-type`/`expectTypeOf`; 366 contain a `Compile-time type contracts` block. **357 files have no guard.** `lat.md/testing.md:49-51` states every test file ends with such a block, and `lat.md/design-decisions.md:83-89` makes compile-time strictness a project rule. Examples without guards: `tests/unit/architecture.test.ts`, `tests/unit/cli.test.ts`, `tests/unit/anti-mint.test.ts`, all 28 `tests/unit/entity-readiness/**` files.

**Exact fix:** add a top-level `// Compile-time type contracts` block at the end of each guarded file with `expectTypeOf(<projectImport>).not.toBeAny()` for each imported symbol from `src/farmbench/**`. For foundation suites (core money/calendar/rng), strengthen to `toEqualTypeOf<Money>()`, `toEqualTypeOf<365>()`/literal phase tuple, `toEqualTypeOf<RNGStream>()` as described in `lat.md/testing.md:51`. Guards are top-level erased statements — they add no `describe` and no spec surface.

## F4 — LOW — documentation states a stronger guarantee than the gate enforces

**Evidence (source-verified + runtime-probed):** `lat.md/testing.md:47-51` says "Every suite carries compile-time type guards"; `bun run types` EXIT=0 does not test for their presence. Combined with test-spec-alignment F1 (the largest spec file is not enforced), a removed guard would not fail any gate.

**Exact fix:** either add a repository check that requires a `Compile-time type contracts` block in every `tests/**/*.test.ts` (wire into `scripts/check-*` and the aggregate `check` chain), or soften `lat.md/testing.md` to describe the current 384/741 coverage and name the exemption. Prefer the gate: it is the stated purpose (`lat.md/testing.md:49` – regressions should fail the type gate).
