# Step 1 — Profile

**Runtime-probed** with `bun run bench:tick` (seed 1, n=40):

```
standard engine tick: n=40 p50=3.163ms p95=22.702ms mean=4.577ms max=28.472ms
synthetic realism_v1 (2x162,000 cells x3 + 1500 head): n=40 p50=0.358ms p95=0.953ms mean=0.421ms max=0.966ms raster=3.7MB checksum=33.8787
memory heap 4.8MB -> 24.5MB (delta 19.67MB)
budgets: standard p95 <= baseline x1.1; realism_v1 full p95 <= 500ms/tick (provisional)
```

Source-read cost centers (no per-function profiler was run; attribution is from code inspection):

1. **`runTick`** (`src/farmbench/engine/tick.ts#runTick`, lines 80-106): iterates up to 15 non-clock systems, then `assertStateInvariants(current)` on every tick unless `options.validate === false`. The invariant sweep is the largest unconditional per-tick cost.
2. **`snapshot` / `stateHash`** (`src/farmbench/engine/facade.ts#snapshot`, `#stateHash`, lines 385-399): `stateHash` calls `canonicalHashCached`, which **source-verified** delegates straight to `canonicalHash` → `canonicalStringify` with no cache. Every snapshot fully serializes state.
3. **`get_observation`** (`src/farmbench/tools/registry/observe.ts:301-324`): calls `buildObservation` directly, bypassing `cachedObservation` (`src/farmbench/engine/observe.ts#cachedObservation`, lines 664-683). The cache exists, is bounded at 16, but this tool never uses it.
4. **RNG draws** (`src/farmbench/core/rng.ts#drawUniform`, lines 180-214): a new `Uint8Array` input plus three framed suffix parts are allocated per draw; the framed domain/seed/stream prefix is cached (max 1,024 entries, lines 128-171).
5. **Rollup** (`src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedZoneMean`, `#cachedFieldRollup`): memoized per `(scope, field, zone, layer, version)`; no cap on `entries`.

## Baseline hashes for equivalence (runtime-probed, seed 1)

- Synthetic realism checksum: `33.8787` (`bun run bench:tick`).
- Manifest fingerprint: `canonicalHash(exports)` of `index.ts` = `f26148c93a1078292e5e2cc094985192623d04bbc98aef1472e126835c9f583b`; `bun run api:check` reports the checked-in manifest matches 1,008 exports.
- Catalog hash from `bun run catalog`: `e0adb84bb32dc1f57befb5b8f3fab48050a645abd7e6265e7db1f59852978a02`.
- `bun run reference:check`: "Reference year verified (3 seeds, 1 fields, 12 scenarios)."

These are the anchors step 4 must reproduce after any change.
