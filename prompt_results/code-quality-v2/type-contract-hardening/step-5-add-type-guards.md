# Step 5 — Add type guards

Ensure each test file ends with a `Compile-time type contracts` block asserting imports are not `any`, and pin exact contracts for branded/frozen primitives.

## Source-verified expectation

`lat.md/testing.md:47-51`: "Every suite carries compile-time type guards via `expect-type` … Each test file ends with a `Compile-time type contracts` block asserting its project imports are not `any`." It names the branded `Money`, frozen `DAYS_PER_CROP_YEAR`, phase tuple, bushel test weights and `RNGStream` as pinned examples. `tsconfig.json:8-23` enables the strict flags and `erasableSyntaxOnly`, which is why the guards are erased at runtime.

## Runtime-probed reality

| Measure | Count |
|---|---:|
| `*.test.ts` files in `tests/` | 741 |
| Files containing `expect-type` or `expectTypeOf` | 384 |
| Files containing the literal `Compile-time type contracts` | 366 |
| `expectTypeOf` occurrences | 3,969 |

`comm` of the two file lists produced **357 test files with no type guard at all**, including `tests/unit/admin-fixes-certification.test.ts`, `tests/unit/anti-mint.test.ts`, `tests/unit/architecture.test.ts`, `tests/unit/cli.test.ts`, `tests/unit/entity-readiness/*.test.ts` and many `tests/unit/engine/*.test.ts`. No file with a `Compile-time type contracts` block lacked `expect-type`.

The gap is concentrated in the same broad unit tree whose spec file lacks the enforcement frontmatter (see test-spec-alignment F1): the `expect-type` guards are top-level statements, not `describe` blocks, so `lat check` cannot detect their absence.

## Existing pinned examples (source-verified)

`tests/golden/noop-run.test.ts` guards `createRun`, `endPhase` and `snapshot` at file scope, as described in `lat.md/testing.md:51`; `bun run types` exited 0 with those guards present.

## Proposed fixes

F3 in [findings-and-fixes.md](findings-and-fixes.md): add a `// Compile-time type contracts` block to the 357 files, using `expectTypeOf(importedSymbol).not.toBeAny()` for each project import touched by the file, and pinned `toEqualTypeOf<...>()` checks for branded/frozen primitives in foundation suites. Sequence the work by suite; do not add `describe` blocks.
