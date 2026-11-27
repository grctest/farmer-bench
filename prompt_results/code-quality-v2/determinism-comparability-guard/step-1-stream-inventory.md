# Step 1 — Stream inventory

Verify every stochastic path draws from a named stream in `RNG_STREAMS` and no new randomness bypasses it.

## Source-verified inventory

`src/farmbench/core/rng.ts:7-88` defines `RNG_STREAMS` — a closed tuple of 80 named streams covering `weather`, `events`, `markets`, `agronomy.pest`, `agronomy.yield_noise`, `livestock`, `dairy`, `apiary`, `labour`, `machinery`, `scenario`, `grid.soil`, `grid.weather_noise`, `herd.individual`, `pen.health`, `weather.ops`, `markets.report`, `owner.illness` and dozens more. `RNGStream` at `:91` is the literal union, so a misspelled stream is a compile error. `uniform` (`:98-106`) accepts only `RNGStream`.

## Runtime-probed bypass scan

`grep -rn "Math.random" src --include=*.ts` → **4 hits, all in doc comments prohibiting it** (`engine/spatial/grid-tick.ts:28`, `engine/spatial/kernels.ts:5`, `engine/spatial/layers.ts:134`, `engine/spatial/parallel/kernels.ts:10`). No executable `Math.random` in `src/`.

`Date.now`/`new Date()` appear in 39 places, all in logging (`logging.ts:47`), persistence metadata (`run-store.ts:438,661,683,869,922,993`, `snapshot-storage.ts:93`, `run-manager.ts:94`, `run-manifest.ts:63`, `run-directory.ts:181`), provider latency/preflight (`ollama.ts:71,126`, `openrouter.ts:100,152`, `preflight.ts:220`, `types.ts:107,135`, `session.ts:603`) and season report timestamps (`season/cli.ts:123,745,786`, `manifests.ts:126,187`, `human-baseline.ts:314,334`, `progress.ts:47`, `reports.ts:148`, `validity/performance.ts:488`). None were found in `FarmState` writers or canonical hash inputs; `lat.md/code-quality-improvements.md:19-25` documents that `attemptContentHash` excludes latency/timestamp evidence.

## Source-verified non-RNG seed path (finding)

`src/farmbench/settings.ts:76-81`:
```
export function resolveSeed(settings, fallback = '1'): string {
  return settings.seedMode === 'fixed' ? fallback : randomUUID();
}
```
`randomUUID()` is entropy from outside `RNG_STREAMS`. It selects **run identity**, not an in-season draw, so a run with `--seed 1` is reproducible; but the default CLI seed mode is non-deterministic. `lat.md/code-quality-improvements.md:50` explicitly records "deterministic-by-default CLI seeding" as *not applied*. This is a documented gap, not a hidden draw (F2).

## Proposed fixes

F2 in [findings-and-fixes.md](findings-and-fixes.md).
