# Step 3 — Preserve coverage

`CONTRIBUTING.md:36` is explicit: "No comment is ever deleted to 'clean up' — coverage stays at ~100%." This audit proposes only in-place rewrites; it does not propose removing a single comment block.

## Measured baseline (source-verified)

| Metric | Count |
|---|---|
| `// @lat:` comments in `src/farmbench/` | 740 |
| Files under `src/farmbench/` with at least one comment | 616 of 616 `.ts` files |
| Restatement candidates flagged in step 1 | 440 (all are rewrite targets, not deletion targets) |
| Comments explicitly left unchanged (already carry intent) | e.g. `core/money.ts:8-13`, `core/errors.ts:1-19`, `engine/clock.ts:3`, `engine/tick.ts:20-25`, `catalog/water.ts:41` |

## Rules for the later implementation pass

1. Replace only the comment text; keep the declaration, value, signature and export unchanged.
2. Keep a `// @lat:` line adjacent to its symbol (see [step-5-backlinks-intact.md](step-5-backlinks-intact.md)).
3. Do not collapse two comments into one, even when the helpers are adjacent (e.g. `crop-quality.ts:38` and `:43` stay separate).
4. Do not convert a comment into a type or a test; the type gate and spec gate are separate contracts (`lat.md/testing.md#Type-level contracts`, `#Test specifications`).

## Validation implication

Because only comment text changes, `tsc --noEmit`, `lat check` and the size gates should be unaffected in fact — but the aggregate `bun run check` could not be executed here (no `bun`). The observed baseline (`tsc` exit 0, `lat check` exit 0, Biome exit 0 with warnings) is the evidence available; see [verification.md](verification.md).
