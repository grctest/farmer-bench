# Stage 3: Sharded close

Capture `nightCloseShardedInline` on the same input. Is it bit-identical, not merely within
tolerance?

| Gate | Status |
| --- | --- |
| Exposed | Yes |
| Reachable | Yes |
| Executed | Source-verified; runtime not re-probed |
| Effective | Partially (see below) |
| Observable | Yes |
| Settled | n/a |
| Repeatable | Yes |

## Trace

- Tool/schema: engine function.
- Registration/availability: `nightCloseShardedInline` (`pool.ts:66`).
- Handler: validates `shardCount`, plans grid shards per raster and herd shards, computes
  partial sums, recombines with `recombineNightClose` (`:73-103`, `:107-125`).
- Comparison: `Object.is(syncClose.value, shardedClose.value)` in the profile
  (`performance.ts:441`); `bitIdentical`/`pass` recorded per shard count.
- Engine mutation: none.
- Scheduler/Night caller: profile (`performance.ts:437`), parity notice
  (`grid-tick.ts:1024`).
- Persisted state/invariants: none.
- Observation/alert: parity entries on the sample.
- Ledger/NAV: none.
- Source symbol: `pool.ts:66`, `performance.ts:441`.
- Evidence class: source-verified.

The input is `syntheticNightCloseInput()` with `layers: 1`, one raster and 128 herd weights
(`performance.ts:374-393`). With one layer the shard split cannot misalign layers, so the
`Object.is` identity proves parity only for that degenerate shape. Float addition is not
associative, and the reference accumulates sequentially while the sharded path groups per
shard, so exact identity is input-dependent rather than guaranteed. Recorded as SP-02.
