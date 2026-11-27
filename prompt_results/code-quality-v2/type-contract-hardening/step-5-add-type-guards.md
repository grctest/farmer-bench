# Step 5 — Add type guards

Ensure each test file ends with a top-level `Compile-time type contracts` block
and that exact contracts are pinned for branded/frozen primitives. Read-only
analysis; no edits.

## 5.1 The requirement

`lat.md/testing.md:37-41`:

> Every suite carries compile-time type guards via `expect-type`, checked by
> `tsc --noEmit` and erased at runtime. Each test file ends with a
> `Compile-time type contracts` block asserting its project imports are not
> `any` … Guards are top-level statements rather than new `describe` blocks.

Canonical shape (verified at `tests/golden/core.test.ts:33-37`):

```ts
// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(canonicalHash).not.toBeAny();
expectTypeOf(canonicalStringify).not.toBeAny();
expectTypeOf(poisson).not.toBeAny();
expectTypeOf(uniform).not.toBeAny();
```

## 5.2 Coverage: improved but still short (TCH-02, High)

Current counts (text search of `tests/**/*.ts`):

| Metric | Count |
|---|---|
| `.test.ts` files | 522 |
| Files with the canonical `Compile-time type contracts` header | 366 |
| Files **without** it | **156** |
| Of those 156, files that import `expect-type` | 15 |
| Files whose only guards sit inside a test/describe body | 2 (`p2-observation-market-paths`, `tier0-season-crash-fixes`) |

Representative unguarded suites include the fixture-heavy cross-file suites that
also carry the TCH-04 non-null assertions/double-casts:
`tests/unit/engine/v3-crossfile-impl.test.ts`,
`v3-crossfile-impl2.test.ts`, `v3-finance-wiring.test.ts`,
`p0-contracts-integrity.test.ts`, `wave-i-certifications-programs.test.ts`,
`agent-readiness-wave-f.test.ts`, plus `tests/unit/agent-readiness-*.test.ts`
cross-file suites. The full 156-file list was enumerated by direct file
comparison during this audit.

**Malformed guards (import but no top-level block):**

- `tests/unit/engine/p2-observation-market-paths.test.ts:70` —
  `expectTypeOf(counterpartySalePriceCents).not.toBeAny();` is indented inside a
  `test(...)` body (visible at `:33-71`), not top level.
- `tests/unit/engine/tier0-season-crash-fixes.test.ts:214-216` — three guards
  indented inside a body.

An in-body exact guard also exists at
`tests/unit/providers/provider-paths.test.ts:225`, but that file *does* have a
top-level block at `:529-536`, so it is not among the 156.

The other thirteen `expect-type` importers without a header:

- `tests/unit/engine/calibrated-agronomy.test.ts`, `calibrated-finance.test.ts`,
  `calibrated-livestock.test.ts`, `calibrated-manure.test.ts`,
  `calibrated-weather.test.ts`, `enterprise-scope.test.ts`,
  `owner-lifecycle.test.ts`, `w2-soil-water-nutrient-physics.test.ts`,
  `wave-a-night-passes.test.ts`, `runner/parcel-transfers.test.ts`,
  `tools/crew-hint.test.ts`, `tools/season-manifest.test.ts`,
  `w1-buy-livestock.test.ts` — `expect-type` imported, no canonical header.

Effect: an import that silently becomes `any` in any of these 156 suites is not
caught by that file's own guard, which is exactly the failure mode the prompt is
hardening against. Proposed fix (text): append the canonical block to every
unguarded `.test.ts`, with `expectTypeOf(import).not.toBeAny()` for each
`src/farmbench/**` import; hoist the in-body guards to top level first. Priority
order: `v3-*`/`p0-*` integrity suites → `agent-readiness-*` cross-file suites →
remaining files. See [`findings-and-fixes.md`](findings-and-fixes.md#tch-02).

## 5.3 Exact primitive pins already present (preserve)

| Contract | Evidence |
|---|---|
| `Money` result | `tests/unit/core/money.test.ts:73` — `expectTypeOf(moneyFromCents(100)).toEqualTypeOf<Money>()`; also `:65-66,75` |
| Frozen `DAYS_PER_CROP_YEAR` = 365 | `tests/unit/core/calendar.test.ts:100` — `expectTypeOf<typeof DAYS_PER_CROP_YEAR>().toEqualTypeOf<365>()`; `:102,110-113` more |
| Bushel test weight | `tests/unit/core/units.test.ts:103` — `BUSHEL_WEIGHT_POUNDS.corn` = `<56>`; `:111` |
| `RNGStream` alias | `tests/unit/core/rng.test.ts:106-111` — `RNG_STREAMS[0]` = `<'weather'>`, `RNGStream` alias, `uniform` parameter |
| Harness code literal | `tests/unit/core/errors.test.ts:98` — `new HarnessError('x').code` = `<'HARNESS_ERROR'>`; `:103-104` |
| Tool boundary | `tests/unit/tools/boundary.test.ts:375-404` — `errorMessage`, `requireToolResultCode`, `ToolResultCode`, `ToolFailureData`, both `ToolEnvelope` arms |

`tests/unit/core/ids.test.ts:33` keeps one intentional `@ts-expect-error`
negative contract. None of these should be loosened.

## 5.4 Proposed additional exact pins (text only)

These are not yet pinned anywhere in `tests/`; add to the natural suites:

- `HarnessFault` shape in `tests/unit/core/errors.test.ts`:
  `expectTypeOf(harnessFaultFrom(new Error('x'),'at')).toEqualTypeOf<HarnessFault>()`
  and pin `HarnessFault['message']` as `string`, `stack` as `string | undefined`.
- `TickSystemContext` closed fields in a tick/engine suite: pin
  `TickSystemContext['seed']` as `string | undefined` (the prior `unknown` is
  fixed at `engine/tick.ts:52` and should be locked in) and `completedClock` as
  `SimClock`.
- `FinanceNightContext` in `tests/unit/engine/finance*/` or `boundary.test.ts`:
  pin `seed` as `string`, `inspectionProbability` as `number`, and the optional
  scratch fields.
- Envelope predicates in `boundary.test.ts`: pin
  `isSuccessfulEnvelope` / `isFailedEnvelope` as type predicates (currently only
  `.not.toBeAny()` at `:395` pattern for `isKnownToolCode`; the two envelope
  predicates are not guarded at all).

## 5.5 Interaction with other findings

The 15 `expect-type`-importing-but-unguarded files overlap with the 49 test-side
non-null assertions (TCH-04) and 98 double-casts, compounding false confidence:
the compiler is suppressed at the fixture site *and* no import guard exists to
catch an import silently becoming `any`. Fix TCH-02 and TCH-04 together.
