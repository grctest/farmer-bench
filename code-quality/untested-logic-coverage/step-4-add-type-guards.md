# Step 4 — Add type guards

`lat.md/testing.md` requires every suite to end with a `Compile-time type contracts` block using `expect-type`; guards are top-level statements (not new `describe` blocks) so they add no spec surface and stay clear of the function-size gate. Existing examples: `tests/unit/core/errors.test.ts:85-93`, `tests/unit/tools/boundary.test.ts:277-296`, `tests/unit/core/rng.test.ts:66-75`.

## Baseline type gate

`bun run types` (i.e. `tsc --noEmit`) exited **0** in this audit. The repository enables `noImplicitReturns`, `noUnusedLocals`, `noUnusedParameters`, and `noPropertyAccessFromIndexSignature` (`lat.md/design-decisions.md#Compile-time strictness`), so each proposed guard must reference an actually imported symbol to avoid an unused-import failure.

## Guards proposed per new/extended test file

| Target file | Guard statements to add |
|---|---|
| `tests/unit/tools/boundary.test.ts` | `expectTypeOf(HarnessError).not.toBeAny();` `expectTypeOf(classifyToolError(new HarnessError('x')).code).toEqualTypeOf<ToolResultCode>();` `expectTypeOf(isBoundaryResultCode).not.toBeAny();` and, for status work in `insurance-readiness-fixes.test.ts`, `expectTypeOf(toolStatusForCode).returns.toEqualTypeOf<ToolStatus>();` |
| `tests/unit/persistence/persisted-json-boundaries.test.ts` | `expectTypeOf(PersistedDataError).not.toBeAny();` `expectTypeOf(parsePersistedScore).not.toBeAny();` `expectTypeOf(parsePersistedScore).returns.toEqualTypeOf<FarmScoreBreakdown>();` `expectTypeOf(parsePersistedToolCalls).returns.toEqualTypeOf<readonly string[]>();` `expectTypeOf(parsePersistedOutcome).returns.toEqualTypeOf<FarmOutcome>();` `expectTypeOf(decodeJsonArtifact).returns.toEqualTypeOf<unknown>();` `expectTypeOf(error.code).toEqualTypeOf<'INVALID_PERSISTED_DATA'>();` |
| `tests/unit/providers/provider-paths.test.ts` | `expectTypeOf(classifyProviderError).returns.toEqualTypeOf<ProviderError>();` `expectTypeOf(ProviderError).not.toBeAny();` `expectTypeOf(redactProviderText).parameter(1).toEqualTypeOf<readonly string[]>();` and `expectTypeOf(err.retryAfterMs).toEqualTypeOf<number | undefined>();` |
| `tests/unit/core/rng.test.ts` / `rng-distributions.test.ts` | `expectTypeOf(rngPhaseCoordinate).returns.toBeString();` `expectTypeOf(choice).returns.toBeString();` (string candidate array) `expectTypeOf(gamma).returns.toBeNumber();` |
| `tests/property/core/rng-calibration.test.ts` | `expectTypeOf(uniform).parameter(1).toEqualTypeOf<RNGStream>();` `expectTypeOf(uniform).returns.toBeNumber();` |
| `tests/unit/core/fallback-warnings.test.ts` | `expectTypeOf(FallbackWarning).not.toBeAny();` `expectTypeOf(withFallbackWarnings).returns.toBeNumber();` (numeric callback) `expectTypeOf(recordFallbackWarning).returns.toBeVoid();` |

## Rules to preserve during implementation

- Keep guards at the end of the file, after all tests, with the same `// Compile-time type contracts …` comment style.
- Prefer exact `toEqualTypeOf` on narrow unions (`ToolStatus`, `ProviderErrorCode`, `FarmOutcome`, `NavBasis`) over `not.toBeAny()` alone; use `not.toBeAny()` for broad module exports.
- Do not introduce `as any` or non-null assertions to satisfy a guard — `design-decisions.md#Compile-time strictness` explicitly bans that style at dynamic seams.
