# Step 4 — Equivalence proof

Evidence: **[RT]** + **[ART]**. Because no code changed, "before" and "after" are the same current tree; equivalence is demonstrated against committed artifacts and repeated fixed-seed runs.

## Already-green equivalence checks
| Check | Result |
|---|---|
| `bun run bench:tick` (seed 1) realism checksum | **33.8787** — matches the prior published baseline [RT] |
| `bun test tests/unit/parallel-determinism.test.ts` | 2 pass / 0 fail, 14 expects [RT] |
| `bun test tests/unit/parallel-rollup-cache.test.ts` | 6 pass / 0 fail, 25 expects [RT] |
| `bun test tests/unit/wire-canonical-helpers.test.ts` | 8 pass / 0 fail, 24 expects [RT] |
| `canonicalHashCached(state) === canonicalHash(state)` | asserted at `zz-todo-v3-contracts.test.ts:1060,1066` [SRC] |
| `bun test tests/unit/zz-todo-v3-contracts.test.ts` | 37 pass / 1 fail — failure is the unrelated CLI-leaderboard artifact case at `:793` (`test-zz-todo-v3-contracts.txt`) [RT] |

## Current drift blockers (not caused by this audit)
- `bun test tests/golden` — **1 fail**: `noop-run.json` committed `catalogHash` is `e0adb84b…` [ART] while the current catalog hash is `408500d4…` [RT]. The assertion at `noop-run.test.ts:53` fails before phase-hash comparison.
- `bun run reference:check` — **FAIL**: seed-2 profit `-26548381 != -26554568`; README and `lat.md/validity-evidence.md` figures drift from the committed artifact [RT] + [ART].

## Protocol for implementation (follow-up)
1. Capture canonical hashes, dated occurrences, and golden shard hashes at seed 1.
2. Land O-3/O-4 as memo-only changes.
3. Re-run `bench:tick`, golden, `parallel-*-test.ts`, and `reference:check`; require byte-identical hashes. Do not update golden/reference artifacts as a shortcut.
