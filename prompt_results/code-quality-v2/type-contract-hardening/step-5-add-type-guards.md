# Step 5 — Add type guards

Guard coverage is partial: 366 of 742 test files end with a `Compile-time type contracts` block, and no gate enforces their presence.

## Evidence

- **runtime-probed:** 742 `*.test.ts` files; 384 reference `expect-type`/`expectTypeOf`; 366 contain a `Compile-time type contracts` block. 376 files therefore have no such block.
- **source-verified:** `lat.md/testing.md:49-53` now states "Guard coverage is not universal across the tree... a new or migrated test file must add its own block rather than assume one is inherited" — the previous overstatement is **resolved**.
- **source-verified:** `tests/golden/noop-run.test.ts:74-77` is the reference pattern (top-level `expectTypeOf(createRun).not.toBeAny()` etc.). Examples without guards include `tests/unit/entity-readiness/**` files and several migration/fix-gate suites.
- **runtime-probed:** no script under `scripts/` mentions `Compile-time type contracts` or `expect-type`, so removing a guard fails neither `bun run check` nor `bun test`.

## Proposed work

Add top-level guard blocks to unguarded files (Y3), prioritizing suites that import from `src/farmbench/**`. Optionally add a repository check that requires the block; otherwise keep the documentation accurate (it now is). Guards are erased statements and add no spec surface.
