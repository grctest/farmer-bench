# Step 4 — Add type guards

`lat.md/testing.md#Type-level contracts` requires each test file to end with a `Compile-time type contracts` block of top-level `expectTypeOf(...)` statements — not test cases, so they add no spec surface. Existing examples: `tests/unit/core/errors.test.ts:97-104`, `tests/unit/core/rng.test.ts:113`, `tests/unit/engine/tick-completeness.test.ts:120-124`, `tests/unit/tools/boundary.test.ts:388-395`.

## Proposed guards for the new tests

`tests/unit/cli/run-command.test.ts` (or the extended existing CLI file):
```
import { expectTypeOf } from 'expect-type';
import { runRunCommand } from '../../../src/farmbench/cli/commands/run.ts';
// ...
// Compile-time type contracts
expectTypeOf(runRunCommand).not.toBeAny();
expectTypeOf(runRunCommand).returns.toEqualTypeOf<Promise<number>>();
```

`tests/unit/engine/crop-completion.test.ts`:
```
import { expectTypeOf } from 'expect-type';
// Compile-time type contracts
expectTypeOf(applyHarvestCompletion).not.toBeAny();
expectTypeOf(applyHarvestCompletion).returns.toEqualTypeOf<FarmState>();
```
(`applyHarvestCompletion` is module-private; if it is not exported for tests, guard the public completion entry point instead and assert branch behavior through it — do not export a symbol solely for a type guard.)

`tests/unit/runner/dispatcher-guard-order.test.ts`:
```
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(isSuccessfulEnvelope).not.toBeAny();
```

## Rules

- Guards are top-level statements, not `describe` blocks, so `require-code-mention: true` spec leaves remain one-per-test.
- `tsc --noEmit` checks them; `bun test` erases them. `tsc --noEmit` passed on the untouched tree, but the new guards could not be compiled here (no test was added).
- Do not add `expectTypeOf(...).toBeAny()` or omit the `not.toBeAny()` clause — the pattern is part of the project's contract (`lat.md/testing.md:49-50`).
