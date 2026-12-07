# Stage 2: Reference close

Capture `nightCloseSync` output and its `hashF32` fingerprint on a synthetic input.

| Gate | Status |
| --- | --- |
| Exposed | Yes |
| Reachable | Yes |
| Executed | Source-verified; runtime not re-probed |
| Effective | Yes (pure) |
| Observable | Yes (`NightCloseResult.value`) |
| Settled | n/a |
| Repeatable | Yes |

## Trace

- Tool/schema: engine function.
- Registration/availability: `nightCloseSync` (`pool.ts:47`).
- Handler: delegates to `referenceNightClose(rasters, layers, herd, cellsPerField)`
  (`kernels.ts:60`): sums each raster with `gridShardSum` over the whole range, adds the herd
  mean/1000, divides by `cellsPerField * fields`.
- Engine mutation: none.
- Scheduler/Night caller: performance profile (`performance.ts:433`).
- Persisted state/invariants: none.
- Observation/alert: `workers: 0`, `fallback: true` identify the reference path.
- Ledger/NAV: none.
- Source symbol: `pool.ts:47`, `kernels.ts:60`.
- Evidence class: source-verified.

Digest: `hashF32([syncClose.value])` (`performance.ts:434`) is FNV-1a over the float64 bytes
of the single scalar (`kernels.ts:82`).
