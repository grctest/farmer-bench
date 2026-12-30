# 03 — Sharded close (`nightCloseShardedInline`) — is it bit-identical?

## Contract from the docs

- `lat.md/spatial-realism.md#Parallel determinism and caching`: "Sharded Night close must be **bit-identical** to the single-threaded reference."
- `lat.md/validity.md#Performance profile evidence`: publishes one float64-byte digest per shard count via `hashF32` and requires "`Object.is` identity at every count".
- `lat.md/spatial-internals.md#Shards and reference close`: `mergeScalarPartials` "uses [`sortByKey`] even though addition is commutative, to pin float accumulation order".

## Source

`src/farmbench/engine/spatial/parallel/pool.ts:58` builds per-shard partials from `planGridShards`/`planHerdShards`, calls `gridShardSum` / `herdShardSum` per shard, then `recombineNightClose` (`pool.ts:137`).

There are two distinct float accumulation orders:

- reference: one running `acc` over every cell of every raster, in raster order (`kernels.ts:62`);
- sharded: a separate accumulator per shard, then `mergeGridPartials` adds the shard totals in field/shard order (`pool.ts:104`).

Float addition is not associative, so "bit-identical" is not a property the implementation can provide in general. The source itself admits this in the live notice's comment (`grid-tick.ts:1543`): *"Partial sums merge with a different float association than the sequential reference, so exact bits are informative only; the canonical 6dp checksum is the comparison that decides parity."* The unit tests likewise compare at 6 dp (`tests/unit/engine/grid-audit-fixes.test.ts:390` uses `toBeCloseTo(reference, 6)` and `Number(x.toFixed(6))`).

## Runtime evidence (`--seed 1`)

`probes/probe-01-parity-identity.seed1.ts` → `.out`:

1. **Synthetic performance input** (1024 cells, 1 layer, 128 herd — the exact shape in `syntheticNightCloseInput`, `performance.ts:459`): bit-identical at 1/2/4/8 shards, delta 0, same digest `1c06dbaa`.
2. **Grid-tick-shaped input** (4000 cells, 18 per-layer rasters, 0 herd):

| shards | value | delta vs sync | bitIdentical | checksumIdentical | digest |
|---|---|---|---|---|---|
| 1 | 0.02832790662171318 | 0 | true | true | `00f6a662` |
| 2 | 0.028327906621713174 | −6.94e-18 | **false** | true | `58f56738` |
| 4 | 0.02832790662171319 | +1.04e-17 | **false** | true | `8cb67489` |
| 8 | 0.028327906621713174 | −6.94e-18 | **false** | true | `58f56738` |

3. **Wide dynamic-range input** (1e6 / 1e-6 alternation): bit differs, and at 4/8 shards even the 6 dp canonical checksum differs (`499855.874876` vs `499855.874875`).

4. `probes/probe-05-parity-notice-realistic.seed1.ts` fills a real 63×63 `GridFieldEntry` with 18 non-uniform rasters and runs the live notice:
   `bitIdentical=false`, `checksumIdentical=true`, sync `1.1117386744000013` vs sharded `1.1117386744000017`; the message still says **"grid shard parity holds at 4 shards"**.

## Verdict on the stage's question

**No — the sharded close is not bit-identical in general ("merely within tolerance" is the true contract).** On the synthetic input the two paths coincide bit-for-bit (so the profile's `Object.is` assertion passes), but on the 18-layer rasters the live notice actually consumes, bits differ at 2/4/8 shards while the 6 dp checksum holds.

## What works / what is broken

- **Works:** the two paths are genuinely distinct implementations; partials sort deterministically (`sortByKey`, `mergeGridPartials`); no RNG/wall-clock; values agree at 6 dp on ordinary inputs; shard ordering is pinned.
- **Broken:** the documented and gate-enforced guarantee is "bit-identical", which is false. The performance gate's strict `Object.is` passes only because the synthetic input (period-17 rationals, 1 layer) is associative-exact; change the input and the gate fails even though the canonical checksum matches. The live notice reports "holds" when bits differ.
- **Missing:** the sharded path is never used by the live Night close, so parity of the real close is untested; the notice's input shape does not match the kernel contract (see 01/F4).

## Fix

- Downgrade the published guarantee to what the code provides: **canonical 6 dp checksum identity**; change the `performance.ts` `parityFailuresForSample` pass condition from `Object.is` to `checksumScalar(sync) === checksumScalar(sharded)` (or keep `Object.is` as an advisory flag, not a gate failure).
- Or make the sharded path truly bit-identical: merge partials into the reference's accumulation order by keeping per-cell contributions and summing once in reference order (e.g. have `gridShardSum` return per-shard arrays, then fold in raster order), which is the only way to satisfy `Object.is` on non-uniform data.
- Fix the notice input shape (pass per-layer rasters with `layers: 1`, or one interleaved raster per field with `layers: 18`).
