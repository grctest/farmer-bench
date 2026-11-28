# Findings and fixes — type-contract hardening (current source)

Severity-ranked proposals only. No repository file was changed. Items that no longer reproduce are listed under **Resolved**.

## Y1 — MEDIUM — surviving non-null assertion in `get_lot_provenance`

**Evidence (source-verified):** `src/farmbench/tools/registry/quotes.ts:566-569` calls `lotFor(state, input)` twice and asserts the second result non-null:

```
const lots =
  lotFor(state, input) === undefined
    ? state.inventory
    : [lotFor(state, input)!];
```

`lotFor` returns `{…} | undefined`. This is the only non-null assertion found in `src/`. `lat.md/design-decisions.md:87` forbids non-null assertions on open bags.

**Exact fix:** replace with:
```
const lot = lotFor(state, input);
const lots = lot === undefined ? state.inventory : [lot];
```
Runtime output is identical (fallback to all inventory rows when no `lotId` resolves). Re-run `bun run types` and `bun test tests/unit/tools/registry-schemas.test.ts`.

## Y2 — MEDIUM — `errorMessage` bypassed at 36 evidence-producing sites

**Evidence (source-verified):** `src/farmbench/core/errors.ts:178` defines the audited extractor, now used at 40+ sites across the tool registry, but 36 sites still inline `error instanceof Error ? error.message : String(error)`. Highest impact: `src/farmbench/season/orchestration.ts:290,377,531` (harness-failure progress/manifest evidence), `src/farmbench/providers/session.ts:284,401,442,452,639,695,713,848` (transcript/telemetry), plus CLI/validity/engine helpers. `session.ts:848` substitutes a hard-coded `'INVALID_BATCH'` string for a non-`Error` throw. `lat.md/error-model.md:53` and `lat.md/code-quality-improvements.md:12` claim universal normalization.

**Exact fix:** import `errorMessage` from `../core/errors.ts` (adjust path depth) in each file and replace the inline ternary; for `session.ts:848` use `errorMessage(error)` while preserving the envelope `notify` shape and failure class. Start with the ten orchestration/session sites. Add a `tests/unit/core/errors.test.ts` case pinning `errorMessage({}) === '[object Object]'` and `errorMessage('x') === 'x'`. No runtime behavior changes for `Error`/non-`Error` values today.

## Y3 — MEDIUM — 376 test files lack a compile-time guard block

**Evidence (runtime-probed):** 742 `*.test.ts` files; 384 reference `expect-type`/`expectTypeOf`; 366 contain a `Compile-time type contracts` block. No `scripts/` file checks for their presence, so removal fails no gate.

**Exact fix:** add a top-level block at the end of each unguarded file with `expectTypeOf(<projectImport>).not.toBeAny()` for each imported `src/farmbench/**` symbol. For foundation suites, strengthen to `toEqualTypeOf<Money>()`, the frozen literal phase tuple, and `toEqualTypeOf<RNGStream>()` as described in `lat.md/testing.md:53`. Guards are erased top-level statements and add no spec surface. Alternatively, add a repository check that requires the block; otherwise keep `lat.md/testing.md:51` accurate (it is now).

## Y4 — LOW — aggregate gates remain red

**Evidence (runtime-probed):** `bun run types` EXIT=0 and `bun run lint` EXIT=0 (warnings only), but `bun run check` EXIT=1 at `file-size`, and `bun test` timed out with 23 failures. `lat.md/code-quality-improvements.md:33` records the red gates honestly.

**Exact fix:** none specific to types — resolve the file-size baseline and source regressions owned by the architecture/validation audits, then re-run the full chain. Do not loosen a `tsconfig.json` flag or weaken a test to reach green.

## Resolved since the previous audit

- **HIGH — guards absent from 357 files with docs claiming universality:** documentation **resolved**. `lat.md/testing.md:49-53` now says "Guard coverage is not universal across the tree"; the source gap (376 files) remains and is recorded as Y3 rather than as a docs defect.
- **No `any`, `@ts-ignore`, or `@ts-expect-error` in `src/`:** confirmed by source-verified scan; never a live finding.
- **Discriminated unions / closed codes:** present and used at the dispatcher seam (`requireToolResultCode`, `isKnownToolCode`); no cast-based narrowing found.
