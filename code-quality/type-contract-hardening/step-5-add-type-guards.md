# Step 5 — Add type guards

Ensure each test file ends with a `Compile-time type contracts` block asserting
its imports are not `any`, and pin exact contracts for branded/frozen
primitives. This document records the coverage audit; all additions are
**proposed** in findings **F-04, F-06** and are not applied.

## 5.1 The canonical block

`lat.md/testing.md:37-41` specifies the pattern: every suite carries
compile-time guards via `expect-type`, checked by `tsc --noEmit` and erased at
runtime; each test file ends with a `Compile-time type contracts` block
asserting its project imports are not `any`; foundation suites additionally pin
exact contracts; and guards are top-level statements rather than new `describe`
blocks.

The canonical header is verbatim:

```ts
// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
```

A representative, well-formed block is `tests/unit/core/money.test.ts:62-76`:

```ts
expectTypeOf(addSafeIntegers).not.toBeAny();
expectTypeOf(allocateMoney).not.toBeAny();
expectTypeOf(allocateMoney).returns.toEqualTypeOf<Money[]>();
expectTypeOf(allocateMoney).parameter(1).toEqualTypeOf<readonly number[]>();
expectTypeOf(moneyFromCents).not.toBeAny();
expectTypeOf(moneyFromCents(100)).toEqualTypeOf<Money>();
```

## 5.2 Coverage measurement (source-verified)

| Metric | Count |
|---|---|
| Test `.ts` files total | 462 |
| Files containing `Compile-time type contracts` | 364 |
| Files importing `expect-type` | 378 |
| Files **without** the block | **98** (all under `tests/unit/`) |
| Files that import `expect-type` but lack the block | **14** |
| `expectTypeOf` / `toEqualTypeOf` / `not.toBeAny` assertions overall | ~3,920 |

The 14 files that import `expect-type` yet lack the canonical block:

```
tests/unit/engine/calibrated-agronomy.test.ts
tests/unit/engine/calibrated-finance.test.ts
tests/unit/engine/calibrated-livestock.test.ts
tests/unit/engine/calibrated-manure.test.ts
tests/unit/engine/calibrated-weather.test.ts
tests/unit/engine/enterprise-scope.test.ts
tests/unit/engine/owner-lifecycle.test.ts
tests/unit/engine/p2-observation-market-paths.test.ts
tests/unit/engine/tier0-season-crash-fixes.test.ts
tests/unit/engine/w2-soil-water-nutrient-physics.test.ts
tests/unit/engine/wave-a-night-passes.test.ts
tests/unit/runner/parcel-transfers.test.ts
tests/unit/tools/crew-hint.test.ts
tests/unit/tools/season-manifest.test.ts
```

Two distinct problems are visible:

1. **Missing header.** `calibrated-agronomy.test.ts` has `expectTypeOf` calls at
   `:123-125` (`calibratedPlantingYieldFactor`, `etDeficitYieldFactor`,
   `continuousCornYieldFactor`) but no `Compile-time type contracts` comment.
   The guards still compile-check, but the file's contract block is not
   discoverable or consistently placed at the end.
2. **Guards inside a test body.** `p2-observation-market-paths.test.ts:70` has
   an indented `expectTypeOf(counterpartySalePriceCents).not.toBeAny();` inside
   a `describe`/`test`, which contradicts `lat.md/testing.md:41` ("top-level
   statements rather than new `describe` blocks") and counts toward the
   function-size gate.

## 5.3 F-04 — Proposed additions

For each of the 98 files without a block, add a top-level block at end-of-file
containing `// Compile-time type contracts …` plus
`expectTypeOf(<each project import>).not.toBeAny();` for every
`src/farmbench/**` import in that file. For the 14 files that already import
`expect-type`, first move any in-body guards to top level (for
`p2-observation-market-paths.test.ts:70`, hoist the assertion out of the test
closure), then add the header and fill in the remaining imports.

Priority order for the additions (highest-risk surfaces first):

1. `tests/unit/engine/p0-*` and `tests/unit/engine/v3-*` integrity/wiring suites
   (e.g. `p0-contracts-integrity.test.ts`, `p0-livestock-integrity.test.ts`,
   `v3-crossfile-impl.test.ts`, `v3-finance-wiring.test.ts`) — these import the
   engine helpers whose `any`-regressions would silently corrupt state.
2. `tests/unit/agent-readiness-*` cross-file suites — they import the tool
   registry and dispatcher surfaces.
3. Remaining `tests/unit/engine/**`, `tests/unit/runner/**`,
   `tests/unit/tools/**` files.

The 48 non-null assertions and 87 `as unknown as` fixture casts concentrated in
several of these same files (F-06) make the missing guards more consequential:
a regression to `any` in a fixture-heavy suite would not be caught by the
file's own guards.

## 5.4 Exact contracts that are already pinned (model for new blocks)

`lat.md/testing.md:40-41` names the foundation pins; the audit verified each:

| Primitive | Exact assertion | Location |
|---|---|---|
| `Money` (brand) | `expectTypeOf(moneyFromCents(100)).toEqualTypeOf<Money>()` | `tests/unit/core/money.test.ts:73` |
| `Money[]` from allocation | `expectTypeOf(allocateMoney(...)).toEqualTypeOf<Money[]>()` | `tests/unit/core/money.test.ts:65`; `tests/property/core/money.test.ts:38,40` |
| `DAYS_PER_CROP_YEAR` | `expectTypeOf<typeof DAYS_PER_CROP_YEAR>().toEqualTypeOf<365>()` | `tests/unit/core/calendar.test.ts:100` |
| Bushel test weight | `expectTypeOf(BUSHEL_WEIGHT_POUNDS.corn).toEqualTypeOf<56>()` | `tests/unit/core/units.test.ts:103` |
| `RNGStream` alias | `expectTypeOf<RNGStream>().toEqualTypeOf<(typeof RNG_STREAMS)[number]>()` | `tests/unit/core/rng.test.ts:69`, `tests/property/core/rng-calibration.test.ts:176` |
| Phase tuple first member | `expectTypeOf(RNG_STREAMS[0]).toEqualTypeOf<'weather'>()` | `tests/unit/core/rng.test.ts:68` |

These are the pattern to extend. Note that `as const` (647 uses in `src/`) is
what makes the `<365>` and `<56>` exact-literal pins possible; loosening any
vocabulary to a wide `number`/`string` would break them at the type gate.

## 5.5 Import-not-any guards on the section-4 authorities

The following exact-contract guards are **proposed** (F-04) so type drift in the
authoritative seam types fails the gate rather than surfacing as runtime
`undefined`:

```ts
// Proposed — add to the relevant existing suites (do not apply without approval).
expectTypeOf<ToolEnvelope>().not.toBeAny();
expectTypeOf(isSuccessfulEnvelope).not.toBeAny();
expectTypeOf(isFailedEnvelope).not.toBeAny();
expectTypeOf<ToolResultCode>().not.toBeAny();
expectTypeOf(requireToolResultCode).returns.toEqualTypeOf<ToolResultCode>();
expectTypeOf(errorMessage).parameter(0).toEqualTypeOf<unknown>();
expectTypeOf(errorMessage).returns.toEqualTypeOf<string>();
expectTypeOf<HarnessFault>().not.toBeAny();
expectTypeOf<TickSystemContext>().not.toBeAny();
expectTypeOf<FinanceNightContext>().not.toBeAny();
```

`tests/unit/tools/boundary.test.ts` already re-extracts `code: '…'` literals to
validate the tool-code inventory (`lat.md/error-model.md:17`), so it is the
natural home for the `ToolResultCode` / `requireToolResultCode` pins;
`tests/unit/core/errors.test.ts` is the natural home for the `errorMessage` /
`HarnessFault` pins. Both files were run in the passing focused test subset
(see [step-6](step-6-validation.md)).

## 5.6 F-06 — test-side non-null and double-cast hygiene

Proposed, lower priority: replace the 48 non-null assertions with named
narrowing helpers (e.g. `firstOrThrow(...)` from `core/first.ts` for
`fields[0]!`, or an explicit `expect(x).toBeDefined()` plus a local guard for
`.find()` results) and replace the 87 `as unknown as` fixture casts with typed
fixture builders where a builder already exists. This is test-only cleanup;
it does not affect production type contracts, so it is ranked Medium in
`findings-and-fixes.md`. Do **not** remove the one intentional
`@ts-expect-error` at `tests/unit/core/ids.test.ts:33` — it is itself a compile
contract that the branded ID types reject cross-domain assignment.
