# Step 3 — Write the test

This step records the *recipe*; the exact proposed tests (target file, suite, fixed seed, assertions, error codes, backlink, and type contracts) are written out in [`findings-and-fixes.md`](findings-and-fixes.md) as proposals. Nothing below was applied.

## Recipe derived from existing conventions

1. **Place** a fast pure test beside the existing `describe` that owns the contract; create a new `describe` only when the contract is distinct, and give it a `// @lat:` comment immediately above it (e.g. `tests/unit/tools/boundary.test.ts:44`).
2. **Seed** every call that takes a seed with a literal fixed seed (`'harness-boundary-1'`, `'rng-boundary-1'`, `'persisted-boundary-1'`); generate property inputs with `fc.assert(..., { seed: 1 })`. Pure parsers need no seed — their determinism is structural, stated explicitly in the proposal.
3. **Assert exact outcomes**: the full classified object (`{ code, message, harness }`), the exact `PersistedDataError.code`, the exact error message text, or a pinned numeric draw. Do not use `toMatchObject` where an exact `toEqual` is possible; never loosen an existing assertion.
4. **Boundary failures** assert both the rejection and the taxonomy code: `HARNESS_ERROR`/`VALIDATION_ERROR` at the tool seam, `INVALID_PERSISTED_DATA` at persistence, `RangeError` for RNG coordinates, `ProviderError.code` + `retryable` + `retryAfterMs` at providers.
5. **Backlink** each new describe to a real section under `lat.md/tests/**`, and add the matching spec text when the section does not yet exist.
6. **Type guard** at file end in a `Compile-time type contracts` block (see [step 4](step-4-add-type-guards.md)).

## Worked shape of one proposed test (illustrative excerpt, not applied)

```ts
// @lat: [[unit-tools#Tool unit tests#exception classification]]
describe('exception classification', () => {
  // ...existing tests unchanged...
  test('an explicit HarnessError classifies as a harness fault, not a domain code', () => {
    const classified = classifyToolError(new HarnessError('loop did not advance'));
    expect(classified).toEqual({
      code: 'HARNESS_ERROR',
      message: 'loop did not advance',
      harness: true,
    });
  });
});
```

This fails if the `instanceof HarnessError` branch at `tool-codes.ts:578-580` is removed, because the generic fallback at `:589` would still return `HARNESS_ERROR` — so the proposal additionally asserts `name === 'HarnessError'` on the constructed error and pins `harness: true`, and (in the full proposal) checks a `FarmBenchError` vs `HarnessError` distinction to prevent a same-code/harness-flag regression from passing silently.

## What is deliberately not written

- No `tests/golden/**` change and no hash update.
- No integration test that calls OpenRouter/Ollama.
- No test that weakens or deletes an existing assertion (in particular, the 5,000-truncation, 1,460-tick, and pinned RNG vectors stay as-is).
