# Step 3 — Write the test (proposed only, not applied)

This document implements prompt §3.3. All code below is a **proposal** to be implemented in a later, separately authorized request. Each test asserts a currently-unverified behavior with a deterministic setup, exact outcome/error message, and a `// @lat:` backlink. No existing assertion is weakened or deleted.

## F-01 — `core/first.ts#firstOrThrow`

New file `tests/unit/core/first.test.ts`:

```ts
/** Fail-loud indexed access: missing first elements must be named, not absorbed. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  first,
  firstOrThrow,
} from '../../../src/farmbench/core/first.ts';

// @lat: [[unit-core#Core unit tests#fail-loud indexed access]]
describe('fail-loud indexed access', () => {
  test('first returns undefined for an empty array and the head otherwise', () => {
    expect(first([])).toBeUndefined();
    expect(first(['a', 'b'])).toBe('a');
  });

  test('firstOrThrow throws a named RangeError for an empty array', () => {
    expect(() => firstOrThrow([], 'herd cohorts')).toThrow(RangeError);
    expect(() => firstOrThrow([], 'herd cohorts')).toThrow(
      'herd cohorts must have at least one entry',
    );
    expect(firstOrThrow(['H-001', 'H-002'], 'herd cohorts')).toBe('H-001');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(first<string>).returns.toEqualTypeOf<string | undefined>();
expectTypeOf(firstOrThrow<string>).returns.toBeString();
```

Spec change: add leaf `## fail-loud indexed access` to `lat.md/tests/unit-core.md` with leading paragraph "Verifies that missing first elements are returned as `undefined` by `first` and raised as a named `RangeError` by `firstOrThrow`." plus `Covers [[tests/unit/core/first.test.ts]] with 2 tests.`

Evidence for exact expectation (probe `/tmp/opencode/coverage-probe.ts`):
```
first([]) => undefined
firstOrThrow([], "herd cohorts") THREW RangeError: herd cohorts must have at least one entry
```

## F-02 — `core/money.ts#roundHalfEvenRatio`

Extend `tests/unit/core/money.test.ts`, reuse `// @lat: [[unit-core#Core unit tests#money primitives]]`; add one test after the existing tie test:

```ts
test('rounds non-tie rationals down or up by the half boundary', () => {
  expect(roundHalfEvenRatio(4n, 3n)).toBe(1n);  // remainder*2 < denominator
  expect(roundHalfEvenRatio(5n, 3n)).toBe(2n);  // remainder*2 > denominator
  expect(roundHalfEvenRatio(-4n, 3n)).toBe(-1n);
  expect(roundHalfEvenRatio(-5n, 3n)).toBe(-2n);
  expect(roundHalfEvenRatio(1n, -3n)).toBe(0n);
  expect(() => roundHalfEvenRatio(1n, 0n)).toThrow(
    'denominator must not be zero',
  );
});
```

Spec change: bump `lat.md/tests/unit-core.md:49` from `with 6 tests.` to `with 7 tests.` (no new section needed).

## F-03 — `core/canonical.ts#encode` typed rejections

Extend `tests/unit/core/canonical.test.ts`, reuse `// @lat: [[unit-core#Core unit tests#canonicalStringify]]`; add one test:

```ts
test('rejects shapes canonical JSON cannot represent without silent loss', () => {
  const symbolKey = { [Symbol('k')]: 1 };
  const accessor = Object.defineProperty({}, 'x', {
    get: () => 1,
    enumerable: true,
  });
  expect(() => canonicalStringify(new Map([[1, 'a']]))).toThrow(
    'Canonical JSON Map keys must be strings',
  );
  expect(() => canonicalStringify(new Date(0))).toThrow(
    'Canonical JSON only allows plain objects',
  );
  expect(() => canonicalStringify(symbolKey)).toThrow(
    'Canonical JSON does not allow symbol keys',
  );
  expect(() => canonicalStringify(accessor)).toThrow(
    'Canonical JSON does not allow accessor properties',
  );
});
```

Spec change: bump `lat.md/tests/unit-core.md:19` from `with 6 tests.` to `with 7 tests.`

Evidence (probe `/tmp/opencode/coverage-probe2.ts`): all four inputs throw the exact messages asserted above.

## F-04 — `tools/tool-codes.ts#blockedAlternatives` crew branch

Extend `tests/unit/tools/boundary.test.ts`, reuse `// @lat: [[unit-tools#Tool unit tests#result-code inventory]]`; add one test:

```ts
test('an injured owner with crew gets delegation alternatives', () => {
  const callable = new Set([
    'get_owner_status',
    'rest_until_fit',
    'assign_task',
    'delegate_work_order',
    'end_day',
  ]);
  expect(blockedAlternatives(callable, 0)).toEqual([
    'get_owner_status',
    'rest_until_fit',
    'end_day',
  ]);
  expect(blockedAlternatives(callable, 1)).toEqual([
    'get_owner_status',
    'rest_until_fit',
    'assign_task',
    'delegate_work_order',
    'end_day',
  ]);
  expect(blockedAlternatives(new Set(['get_owner_status']), 1)).toEqual([
    'get_owner_status',
  ]);
});
```

Import `blockedAlternatives` from `src/farmbench/tools/tool-codes.ts` (not currently imported in `boundary.test.ts`). Spec change: bump `lat.md/tests/unit-tools.md:37` from `with 2 tests.` to `with 3 tests.`

Evidence: combined coverage of the six injury-related suites leaves `tool-codes.ts:127-132` uncovered; probe output shows the two exact arrays above.

## F-05 — `providers/prompt.ts#buildDayPrompt` late trims

Extend `tests/unit/providers/p0-prompt-pipeline.test.ts`, reuse `// @lat: [[unit-providers#Provider unit tests#prompt windows are honest about truncation]]`; add one test with a fixed seed and a tight budget so the trim loop reaches the late steps:

```ts
test('late trims report postings and yesterday in trimmedSections', async () => {
  const run = await createRun({ seed: 'p0-late-trims' });
  // Grow the observation deterministically: >25 postings and a yesterday field.
  const session = createSession(run, /* oversized observation fixture */);
  const { window } = buildDayPrompt(session, 1, 1_200);
  expect(window.trimmedSections).toContain('postings');
  expect(window.trimmedSections).toContain('yesterday');
});
```

The fixture shape must be taken from the real `Observation` constructor used by `tests/unit/providers/session-day-loop.test.ts:107-132` (which already drives a day-1 prompt with a `yesterday` field); the exact fixture is implementation work for the later request, not invented here. The assertion target is `window.trimmedSections` (`prompt.ts:658`), which currently lacks positive coverage for these two steps. Spec change: bump `lat.md/tests/unit-providers.md:61` from `with 3 tests.` to `with 4 tests.`

## F-06 — unseeded fast-check properties

For every `fc.assert(...)` call in `tests/property/**` that lacks options, add `{ seed: 1, numRuns: 100 }` as the third argument, preserving the existing property and expectations, e.g.:

```ts
// before
fc.assert(
  fc.property(fc.integer(...), (value) => { ... }),
);
// after
fc.assert(
  fc.property(fc.integer(...), (value) => { ... }),
  { seed: 1, numRuns: 100 },
);
```

Only `tests/property/core/rng-calibration.test.ts:182` currently has a seed. No spec text change is needed (describe names and `@lat:` backlinks are unchanged); this changes determinism of generated inputs, not assertions. Choose `numRuns` to keep runtime comparable to today.

## F-07 — calendar boundary rejects

Extend `tests/unit/core/calendar.test.ts`, reuse `// @lat: [[unit-core#Core unit tests#fixed crop-year calendar]]`; add one test:

```ts
test('coordinate converters reject out-of-domain inputs', () => {
  expect(() => absoluteRunDay(-1, 1)).toThrow(
    'year index must be a non-negative safe integer',
  );
  expect(() => absoluteRunDay(0, 366)).toThrow(
    'day must be a safe integer within the crop year',
  );
  expect(() => weekdayForRunDay(1, -1)).toThrow(
    'year index must be a non-negative safe integer',
  );
  expect(() => runDayFromCalendarDate(13, 1)).toThrow(
    'month must be an integer from 1 through 12',
  );
});
```

`absoluteRunDay` must be added to the imports. Spec change: bump `lat.md/tests/unit-core.md:13` from `with 7 tests.` to `with 8 tests.`

Evidence (probe `/tmp/opencode/coverage-probe2.ts`): all four inputs throw the exact messages asserted above.
