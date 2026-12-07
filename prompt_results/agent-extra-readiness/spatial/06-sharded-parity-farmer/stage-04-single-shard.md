# Stage 4: Single shard

Does `nightCloseShardedInline` hard-code one shard, so a multi-worker claim would be
untested?

| Gate | Status |
| --- | --- |
| Exposed | Yes |
| Reachable | Yes |
| Executed | Source-verified |
| Effective | Yes (multi-shard is exercised) |
| Observable | Yes |
| Settled | n/a |
| Repeatable | Yes |

## Trace

- Tool/schema: engine function.
- Registration/availability: `pool.ts:66-72`.
- Handler: `const shardCount = input.shardCount ?? 1;` and it throws unless the value is a
  positive safe integer. The default is 1 but callers pass 2, 4 and 8
  (`performance.ts:210`, `:437-440`).
- Engine mutation: none.
- Scheduler/Night caller: profile; the notice passes `GRID_SHARD_PARITY_SHARD_COUNT = 4`
  (`grid-tick.ts:159`, `:1026`).
- Persisted state/invariants: none.
- Observation/alert: `parities[]` carries one entry per shard count.
- Ledger/NAV: none.
- Source symbol: `pool.ts:69`, `performance.ts:210`.
- Evidence class: source-verified.

The suspected "hard-coded one shard" seam is **not** present in the current source. The
`verifyNightCloseParity` helper (which defaults to one shard) is separate and dead
(stage 5).
