# Step 6 — Validation

The invariant and provenance tests are mostly green; one stale test and the golden/reference gates are red.

## Commands and results

| Command | Result | Evidence |
|---|---|---|
| `bun test tests/unit/p0-canonical-persistence.test.ts` | 8 pass, 1 fail (stale in-place-mutation test) | runtime-probed |
| fixed-seed replay probe (seed `1`, twice) | 13 rows, 0 mismatches | runtime-probed |
| `bun run golden` | FAIL — catalog hash drift (`408500d4…` vs `e0adb84b…`) | runtime-probed |
| `bun run reference:check` | FAIL — seed-2 drift | runtime-probed |
| `bun run check` | FAIL at `file-size` | runtime-probed |
| `node_modules/.bin/lat check` | PASS | runtime-probed |

## Proposed validation order

1. Rewrite the stale test (I1) to match the immutable-copy behavior.
2. Add or decline the envelope-cache regression test (I2); if declined, switch to uncached serialization.
3. Re-run `bun run check`, golden, `bun run reference:check`, and invariant tests.

Do not change canonical bytes, field order, physics, values or ruleset behavior to reach green.
