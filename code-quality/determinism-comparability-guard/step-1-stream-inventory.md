# Step 1 — Stream inventory

Verify every stochastic path draws from a named stream in `RNG_STREAMS` and that no new randomness bypasses it.

## Intent from the docs

`lat.md/simulation.md#Determinism` and `lat.md/design-decisions.md#Determinism first` state that each domain owns a named stream and that wall-clock time is excluded from state and hashing. `lat.md/design-decisions.md#Resource discipline` adds that the RNG reuses a bounded prefix cache. The intended model is isolation: a new draw in one stream cannot move another stream's values.

## What the source actually does

`src/farmbench/core/rng.ts:7-87` exports `RNG_STREAMS` with **79** stream names covering weather, events, markets, agronomy, livestock, apiary, labor, machinery, spatial (`grid.soil`, `grid.weather_noise`, `herd.individual`, `pen.health`), and dozens of narrow scenario streams. `RNGStream` is the string-literal union of that array (`rng.ts:90`), so the TypeScript compiler rejects any stream name not registered — `tsc --noEmit` passes.

Every distribution is a pure function of `(seed, stream, day, phase, index)`: `uniform` (`:97-105`), `normal`/`logNormal` (`:216-260`), `bernoulli` (`:263-278`), `choice` (`:281-302`), `poisson` (`:305-344`), `gamma` (`:347-357`), `beta` (`:360-398`). Derived distributions domain-separate their sub-draws with suffixed stream names such as `${stream}/bernoulli`, `${stream}/normal/radius`, `${stream}/attempt/${n}/accept` (`:276,417-426,478-500`), so retries and sub-draws cannot collide with the caller's coordinate.

A census of the 68 engine/tool files containing draw calls found no bypass:

- No `Math.random` in any executable `src/farmbench` path (the only matches are `Math.random` mentioned in comments at `spatial/grid-tick.ts:28`, `spatial/kernels.ts:5`, `spatial/layers.ts:134`, `spatial/parallel/kernels.ts:10`; the parallel-kernel comment explicitly forbids it).
- No `Date.now`/`performance.now` in any engine draw path. `Date.now` appears only in provider latency (`providers/ollama.ts:71,126`, `providers/openrouter.ts:100,152`), provider rate-limit math (`providers/types.ts:125`), and performance budgets (`validity/performance.ts:93-112,273-275`) — none feed state or hashes. `performance.now` also appears in spatial I/O timing (`spatial/io.ts:184,210`).
- `new Date()` appears only in logging, run-directory/manifest/store metadata, season manifests/reports, and validity evidence (`logging.ts:47`, `persistence/{run-directory,run-manager,run-manifest,run-store,snapshot-storage}.ts`, `season/{cli,manifests,progress,reports,human-baseline}.ts`, `validity/performance.ts:488`). These are artifacts/provenance, not canonical state.
- `randomUUID()` is used for temporary file names and lock tokens (`persistence/archive.ts:281`, `persistence/atomic-write.ts:18,51`, `persistence/run-directory.ts:178`, `runner/results.ts:1236`, `season/human-baseline.ts:469`) and for dispatcher telemetry IDs (`runner/dispatcher.ts:412`) — again outside the hashed state. The one place it can become a *seed* is `settings.ts#resolveSeed` when `seedMode === 'random'` (`src/farmbench/settings.ts:76-81`), documented and overridden by `--seed` / `FARMBENCH_SEED_MODE=fixed`.
- No `localeCompare` or `Intl.Collator` appears anywhere in `src/farmbench`; the only `localeCompare` strings are the warning in `canonical.ts:175-178`.

## Dated-occurrence producers use registered streams

| Domain | Producer | Stream(s) | Evidence |
|---|---|---|---|
| Weather | `dailyWeather`, forecasts, hail/swath, field weather, climate regime | `weather` | `weather.ts:208,281-284,313-315,342,358,362,420,604,614,700,828,843,1011,1020,1151-1162,1283,1319,1328,1389` |
| Precipitation | `gammaPrecipMm` | `weather` (`precip-gamma` phase) | `calibrated-weather.ts:222-233` |
| Events | `rollEvents`, theft/outage day rolls, heat-dome arm | `events` | `events.ts:138,188,258,272,574,577` |
| Markets/prices | `stepMarketPrices` | `markets` | `markets.ts:381,411` via `rngPhaseCoordinate` |
| Cash bids / report steps | `cashBidCents`, `reportStepBps` | `markets.report` | `market-rhythm.ts:61,139,145` |
| Supply shocks | shock roll / severity | `supply.shocks` | `supply-shocks.ts:32,203` |
| Yield noise | perennial-block noise | `agronomy.yield_noise` | `perennial-blocks.ts:613` |
| Spatial/realism | grid raster, herd individuals | `grid.soil`, `grid.weather_noise`, `herd.individual` | `parallel-determinism.test.ts:31-45` fixtures; `grid-tick.ts` gates these to realism |
| Work windows | smoke/lightning flags | `weather.ops` | `work-windows.ts` (link in `lat.md/weather.md#Work windows`) |
| Competitors | NPC arena jitter | `competitors` | `competitor-arena.ts` (link in `lat.md/events-markets.md#Supply shocks and competitors`) |

## Candidate gaps (see findings)

- The `climate` stream is registered at `rng.ts:33` but **no draw call uses it**: every `'climate',` literal in `src/farmbench` is a system name, domain label, or catalog key (`tick.ts:20`, `systems.ts:139`, `weather.ts:928`, `tools/registry/advanced-systems.ts:1682`, `validity/{calibration,calibration-bands-late}.ts`). Climate-regime selection instead draws on the `weather` stream with phase `climate-regime` (`weather.ts:692-700`). Isolation still holds because the phase coordinate never collides with other weather draws; this is a stream-hygiene/documentation mismatch, not a replay bug (F-06).
- All 79 streams are typed-checked, but there is no runtime assertion that a dynamically built stream (e.g. a template literal) is registered — none currently exists, so the guarantee is compile-time only (informational).

## Conclusion

**Stream inventory: PASS with one hygiene note.** No stochastic path in `src/farmbench` bypasses `RNG_STREAMS` into state/hash; wall-clock and UUID sources are confined to metadata, provider timing, performance budgets, and the opt-out seed policy.
