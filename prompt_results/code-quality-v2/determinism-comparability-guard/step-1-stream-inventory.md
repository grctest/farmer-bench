# Step 1 — Stream inventory

Verifies every stochastic path draws from a named stream in `RNG_STREAMS` and hunts for randomness that bypasses it.

## Declared streams

`src/farmbench/core/rng.ts:7-87` defines `RNG_STREAMS` as a frozen-as-const tuple of **79** names, and `src/farmbench/core/rng.ts:90` derives the closed `RNGStream` union from it. Domains relevant to dated occurrences include `weather` (`rng.ts:8`), `events` (`rng.ts:9`), `markets` (`rng.ts:10`), `agronomy.pest` (`rng.ts:11`), `agronomy.yield_noise` (`rng.ts:13`), `competitors` (`rng.ts:32`), `climate` (`rng.ts:33`), plus later additions `wildlife` (`rng.ts:72`), `weather.ops` (`rng.ts:84`), `markets.report` (`rng.ts:85`) and `owner.illness` (`rng.ts:86`).

Every public distribution takes `stream: RNGStream`: `uniform` (`rng.ts:97-105`), `normal` (`rng.ts:216-235`), `logNormal` (`rng.ts:238-260`), `bernoulli` (`rng.ts:263-278`), `choice` (`rng.ts:281-302`), `poisson` (`rng.ts:305-344`), `gamma` (`rng.ts:347-357`), `beta` (`rng.ts:360-398`). Domain suffixes such as `/bernoulli`, `/choice`, `/poisson`, `/normal` are appended at the `drawUniform` call sites (`rng.ts:276`, `:294`, `:324`, `:417-426`, `:379/:387`), so derived streams are domain-separated even though the parameter type is the union.

`rngPhaseCoordinate(yearIndex, phase, entityType, entityId)` (`rng.ts:108-121`) builds a strict JSON coordinate that folds the year and stable entity identity into the `phase` address; it rejects empty parts and negative/non-safe years (`rng.ts:114-119`). It is used across the engine (92 call sites found by source search), including markets (`src/farmbench/engine/markets.ts:387`, `:417`), events (`src/farmbench/engine/events.ts:144`, `:278`) and wildlife (`src/farmbench/engine/wildlife.ts:168`, `:201`).

## Bypass hunt (read-only source search)

- `Math.random`: **no executable occurrence in `src/`**. The only matches are explanatory comments declaring its absence (`src/farmbench/engine/spatial/grid-tick.ts:28`, `src/farmbench/engine/spatial/layers.ts:134`, `src/farmbench/engine/spatial/parallel/kernels.ts:10`, `src/farmbench/engine/spatial/kernels.ts:5`).
- `Date.now` / `new Date` / `performance.now`: present only in logging (`src/farmbench/logging.ts:47`), persistence timestamps (`src/farmbench/persistence/run-store.ts:438`, `:661`, `:683`, `:869`, `:922`, `:993`; `run-manifest.ts:63`; `run-manager.ts:94`; `snapshot-storage.ts:93`), provider latency/telemetry (`src/farmbench/providers/types.ts:107`, `:135`; `openrouter.ts:100`, `:152`; `ollama.ts:71`, `:126`; `session.ts:603`, `:650`, `:722`), season report/progress timestamps (`src/farmbench/season/reports.ts:148`; `progress.ts:47`; `cli.ts:123`, `:745`, `:786`; `manifests.ts:126`, `:187`; `human-baseline.ts:314`, `:334`) and the performance harness (`src/farmbench/validity/performance.ts:93-112`, `:273-275`, `:488`). These are evidence/display fields. `src/farmbench/season/manifests.ts#attemptContentHash` deliberately excludes timing/error evidence from hashed content, as documented in `lat.md/code-quality-improvements.md:17-18`; wall-clock is therefore kept out of canonical state hashes.
- `localeCompare`: **no executable occurrence in `src/`**; only the prohibition note in `src/farmbench/core/canonical.ts:174-177` and the corresponding note in `src/farmbench/engine/observe.ts:1175`.
- Hardcoded-seed draws: `src/farmbench/engine/scenario.ts:442-445` derives opening `stoneLoad` from `uniform('farmbench', 'scenario', 0, 'stone-load:F-001', 0)` — a constant-seed draw, so that opening attribute is identical across all seeds (finding L-5).
- Default-seed fallbacks: `src/farmbench/engine/system-seed.ts:2-4` returns `'farmbench'` when `context.seed` is absent; many tool handlers and engine helpers follow the same pattern (e.g. `src/farmbench/tools/registry/market-channels.ts:105`, `src/farmbench/tools/livestock/registry-livestock-depth.ts:315`, `src/farmbench/engine/crop-operations.ts:580-583`, `:890`, `:1004`). In the live dispatcher the seed is always threaded (`src/farmbench/runner/dispatcher.ts:553`, `:1373`), so this is a boundary-hardening gap rather than an active replay failure (finding L-3).
- Declared-but-unused stream: `'climate'` is registered (`rng.ts:33`) but regime draws use `'weather'` with phases `climate-regime` / `climate-severity` (`src/farmbench/engine/weather.ts:724`, `:867`). Isolation still holds by phase separation (finding L-4).

## Conclusion

The stream inventory is complete and executable randomness does not bypass the named-stream design in production paths. The gaps found are boundary defaults and a constant-seed opening draw, documented in `findings-and-fixes.md` as L-3/L-4/L-5. No code was changed.
