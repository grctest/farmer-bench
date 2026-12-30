# 06 — Cell fingerprint (`hashF32` digests across the two paths)

## Contract from the docs

- `lat.md/spatial-internals.md#Shards and reference close`: "`hashF32` hashing results for parity checks".
- `lat.md/validity.md#Performance profile evidence`: "publishing one float64-byte digest per count via `hashF32` and requiring `Object.is` identity at every count".

## Source

`src/farmbench/engine/spatial/parallel/kernels.ts:84`:

```ts
export function hashF32(values: Float32Array | readonly number[]): string {
  ...
  F64_VIEW.setFloat64(0, cellValue, true);
  ...
}
```

- It is FNV-1a over **8 float64 bytes per value**. The doc's "float64-byte digest" is accurate; the symbol name `hashF32` is not (it does not hash float32 bits). Probe 01 prints `hashF32([1.5]) = 0c564740`.
- The digest is **not** what the live notice compares: `shardParityNoticeForEntry` compares `sync.value === sharded.value` and `checksumScalar` (6 dp), and never computes a digest.
- The digest is what `runPerformanceProfile` publishes per shard count (`syncDigest`, `shardedDigest`) and what `parityFailuresForSample` recomputes (`performance.ts:735`): `digestsMatch = syncDigest === shardedDigest`, `derivedPass = bitIdentical && digestsMatch`.

## Runtime evidence (`--seed 1`)

`probes/probe-01-parity-identity.seed1.ts`:

| Input | sync digest | shards 1 | 2 | 4 | 8 |
|---|---|---|---|---|---|
| synthetic (1024×1 layer, 128 herd) | `1c06dbaa` | `1c06dbaa` | `1c06dbaa` | `1c06dbaa` | `1c06dbaa` |
| grid-tick-shaped (4000 cells ×18 layers) | `00f6a662` | `00f6a662` | `58f56738` | `8cb67489` | `58f56738` |
| wide dynamic range | `6b7bd13d` | `6b7bd13d` | `8482d7c4` | `b62ff57b` | `188e1512` |

The digest is an exact-bit fingerprint: it differs the moment any last-bit float association difference appears, even when the 6 dp canonical checksum agrees. That makes it a good fingerprint and a bad parity *gate* given the implementation is not bit-identical (03).

`probes/probe-03-performance-profile.seed1.ts` publishes per-count digests: all four counts show `syncDigest = shardedDigest = 1c06dbaa` for the synthetic input, so `derivedPass` is true.

## What works / what is broken

- **Works:** the digest is deterministic, byte-stable, and actually computed from the values (not asserted). It is derived and recomputed by the gate rather than trusted (`comparePerformanceProfile` recomputes `bitIdentical` and `digestsMatch` from the published numbers).
- **Broken:** the digest requirement is stricter than the implementation can satisfy on realistic inputs. On the exact 18-layer shape the live notice uses, the two paths produce *different* digests, so if the profile ever used that shape `comparePerformanceProfile` would fail the release gate while the notice would still print "parity holds".
- **Misnamed:** `hashF32` hashes float64 bytes; a reader could take it for a float32-bit digest.
- **Missing for an agent:** no tool returns the digest; `get_grid_status` has no digest field (probe 05).

## Fix

- Rename to `hashFloat64Bytes` (or change the implementation to hash actual float32 bits and re-pin the digest tests), and update the doc reference in the same change.
- Align the two comparisons: either both compare `checksumScalar` (6 dp) or both compare digests; use the same `compare` helper in `performance.ts` and `shardParityNoticeForEntry`.
- Surface the digest in the agent-facing parity read tool (see 01) so the fingerprint is observable, not just asserted.
