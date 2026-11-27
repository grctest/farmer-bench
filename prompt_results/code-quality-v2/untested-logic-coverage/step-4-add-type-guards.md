# Step 4 — Add type guards (proposed only, not applied)

This document implements prompt §3.4. Per `lat.md/testing.md:37-40`, every suite ends with a top-level `Compile-time type contracts` block using `expect-type`; guards are statements, not `describe` blocks, so they add no spec surface. Existing blocks must be preserved; below are the additions proposed for each target file.

## `tests/unit/core/first.test.ts` (new file)

```ts
expectTypeOf(first<string>).returns.toEqualTypeOf<string | undefined>();
expectTypeOf(firstOrThrow<string>).returns.toBeString();
expectTypeOf(firstOrThrow).parameter(1).toEqualTypeOf<string>();
```

## `tests/unit/core/money.test.ts` (existing block, `money.test.ts:62-75`)

```ts
expectTypeOf(roundHalfEvenRatio(1n, 2n)).toEqualTypeOf<bigint>();
expectTypeOf(roundHalfEvenRatio).parameter(0).toEqualTypeOf<bigint>();
```

(`roundHalfEvenRatio` is already declared `not.toBeAny()`; the two lines above pin its parameter/return types against the new non-tie tests.)

## `tests/unit/core/canonical.test.ts` (existing block, `canonical.test.ts:68-71`)

```ts
expectTypeOf(canonicalStringify).parameter(0).toEqualTypeOf<unknown>();
expectTypeOf(canonicalStringify).returns.toBeString();
```

## `tests/unit/tools/boundary.test.ts` (existing block, `boundary.test.ts:375-404`)

```ts
expectTypeOf(blockedAlternatives).not.toBeAny();
expectTypeOf(blockedAlternatives).returns.toEqualTypeOf<readonly string[]>();
```

## `tests/unit/providers/p0-prompt-pipeline.test.ts` (verify/extend existing block)

```ts
expectTypeOf(buildDayPrompt).not.toBeAny();
// Pin the degradation surface the new trims assert:
expectTypeOf(buildDayPrompt).returns.toHaveProperty('window.trimmedSections');
```

If `toHaveProperty` is not supported by the pinned `expect-type` version, use a captured value instead:

```ts
const built = buildDayPrompt(session, 0, 1_200);
expectTypeOf(built.window.trimmedSections).toEqualTypeOf<readonly string[] | undefined>();
```

## `tests/unit/core/calendar.test.ts` (existing block, `calendar.test.ts:100-113`)

```ts
expectTypeOf(absoluteRunDay).not.toBeAny();
expectTypeOf(absoluteRunDay).returns.toBeNumber();
```

## Property suites (F-06)

No new type guards are required: adding `{ seed: 1, numRuns: 100 }` does not change the imported symbols or their types. Keep each file's existing `Compile-time type contracts` block intact.

## Validation

`bun run types` (i.e. `tsc --noEmit`) must stay green. Baseline recorded in [validation-evidence.md](validation-evidence.md): `$ tsc --noEmit`, `EXIT_TYPES=0`.
