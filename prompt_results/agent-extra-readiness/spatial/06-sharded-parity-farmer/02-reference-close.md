# 02 — Reference close (`nightCloseSync`)

## Contract from the docs

- `lat.md/spatial-realism.md#Parallel determinism and caching`: "`nightCloseSync` is the reference path".
- `lat.md/spatial-internals.md#Shards and reference close`: "`referenceNightClose` is the single-threaded truth, with `hashF32` hashing results for parity checks."
- `lat.md/validity.md#Performance profile evidence`: the grid case "checks `nightCloseSync` (the `--workers=0` fallback, `workers: 0`, `fallback: true`) against `nightCloseShardedInline`".

## Source

`src/farmbench/engine/spatial/parallel/pool.ts:39`:

```ts
export function nightCloseSync(input: NightCloseInput): NightCloseResult {
  return {
    value: referenceNightClose(input.rasters, input.layers, input.herd, input.cellsPerField),
    workers: 0,
    fallback: true,
  };
}
```

`referenceNightClose` (`src/farmbench/engine/spatial/parallel/kernels.ts:62`) is a plain sequential reduction:

- for each raster: `acc += gridShardSum({ raster, layers, start: 0, end: raster.length })`
  (`gridShardSum` reads `raster[i] * 0.5 + raster[i+1] * 0.3 + raster[i+2] * 0.2`, striding by `layers`),
- then `herdSum += herd[i]`,
- returns `acc / (cellsPerField * fields) + herdSum / max(1, herd.length) / 1000`.

`hashF32` (`kernels.ts:84`) is FNV-1a over **float64** bytes (`DataView.setFloat64`) — 8 bytes per value, despite the `F32` name. The doc's "float64-byte digest" wording matches the implementation; the symbol name does not.

## Runtime evidence (`--seed 1`, synthetic input identical to `syntheticNightCloseInput` in `performance.ts`)

`probes/probe-01-parity-identity.seed1.ts` → `.out`:

```
== synthetic performance input (1024 cells, 1 layer, 128 herd) ==
sync.value=0.8499602575533354 workers=0 fallback=true
referenceNightClose==sync.value: true
sync checksumScalar=0.84996 hashF32=1c06dbaa
```

The parsed detail (`workers: 0`, `fallback: true`, `value: 0.8499602575533354`, digest `1c06dbaa`) matches the `parity` block published by `runPerformanceProfile` in probe 03.

`verifyNightCloseParity({...input, shardCount: 4})` also returns
`{"syncChecksum":0.84996,"shardedChecksum":0.84996,"identical":true,"workers":4}` — but that helper has **no caller** anywhere in `src/`, `scripts/` or `tests/` (only its declaration; documented as such in `lat.md/spatial-internals.md#Shards and reference close`). It is a dead exported helper.

## What works / what is broken for an AI agent

- **Works:** the reference is a pure, deterministic function of its input; it has no side effects, no RNG, no wall-clock; `nightCloseSync` is exactly `referenceNightClose`; `hashF32` is stable. Both are exercised only by the performance profile, the bench, the opt-in notice, and tests.
- **Missing for an agent:** nothing on the public tool surface calls or exposes the reference close. An agent cannot run it (no tool), cannot see its digest (no field in `get_grid_status`), and cannot compare it to the sharded path.
- **Dead helper:** `verifyNightCloseParity` (`pool.ts:164`) is exported but has no live caller — a published helper with no caller.

## Fix

- Either delete `verifyNightCloseParity` or route the performance parity loop through it so the "parity helper" the docs advertise is the one the gate actually executes.
- Add a read tool (or a read-only field in `get_grid_status`) that returns `{value, digest}` for `nightCloseSync` on a supplied bounds-free summary so an agent can sanity-check the reference; or explicitly document that this seam is operator-only.
