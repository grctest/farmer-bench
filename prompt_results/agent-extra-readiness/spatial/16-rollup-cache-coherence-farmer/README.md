# Prompt: The rollup-cache-coherence farmer

Audit of `prompts/extra-prompts/spatial/16-rollup-cache-coherence-farmer.md` for
the narrow lens: **zone rollup means are invalidated on every dirty tick so
cell changes reach field quality and NAV**. Fixed seed `1`, ruleset
`realism_v1`, re-derived from current source on 2026-12-29.

## Verdict

**Pass with caveats — the dirty-version cache is coherent (warm → bump →
recompute → hit) and field quality does reach NAV, but the rollup cache is
only consulted by `get_grid_status` moisture means; `qDayRollup` and NAV
bypass it entirely, so the cache cannot mask a quality change and the
docs' "scouting / soil-test / observation readers must call this" seam is
unimplemented.**

- The cache mechanics are correct: `createRollupCache` starts at version 0
  with empty entries; `cachedZoneMean` misses once then hits; `markRollupDirty`
  bumps the version, clears entries, retains one stale generation and forces a
  recompute (probe 2, probe 3).
- A real dirty tick bumps the version: probe 3 warmed at version 4, forced a
  hail dirty day through `advance_one_day`, and read version 8, entries 0,
  `staleEntries` 1, and a recomputed zone mean equal to a fresh `zoneMean`.
- Quality is live and reaches NAV: the Night close writes `gridQuality`
  (`qDayByZone` 0.974833 → 0.969782 across the forced dirty day), and
  `computeNav().growingCrops` moves 96 → 20 cents when quality drops 1 → 0.2.
- Three medium defects: the quality/NAV path never uses the rollup cache
  (`qDayRollup` reads per-cell `qDay` directly); `cachedFieldRollup` and
  `staleZoneMean` have zero live callers; field/zone `qDay` is absent from
  `get_field_status`, `get_observation`, `get_zone_detail` and
  `get_management_zones` and only appears in `get_grid_status` after the first
  tick (via process-global `lastGridTickStats()`).
- Two low defects: `get_grid_status` reads process-global `lastGridTickStats()`
  instead of the session's world; the dispatcher's `rollupCache` operator
  telemetry never reaches the agent's observation payload.
- Two named probe surfaces are silent on this seam: `bun run farmbench smoke
  --seed 1` is an `m0_noop_clock_smoke` that runs no farm mechanics, and
  `bun scripts/bench/parallel-bench.ts` does not import `rollup-cache.ts`.

## Evidence summary

| Check | Result | Evidence class |
|---|---|---|
| Orientation under seed 1 (zones/acres, cache v0/empty) | zones Z-01/Z-02 visible; cache version 0, entries 0; no qDay, no cache version, `liveGrid: null` before first tick | `runtime-probed` (probe 1) |
| Warm the cache | miss → hit at version 0, exact `zoneMean` value | `runtime-probed` (probe 2) |
| Dirty tick bumps and clears | version 4 → 8, bumps 4 → 8, entries 1 → 0, `staleEntries` 1, reason `tick:night:2` | `runtime-probed` (probe 3) |
| Re-read recomputes | 138.226 → 135.126, equals fresh `zoneMean` | `runtime-probed` (probe 3) |
| Field quality moves | `qDay` 0.974833 → 0.969782 after forced dirty day | `runtime-probed` (probe 3) |
| Quality reaches NAV | `growingCrops` 96 → 20 cents for qDay 1 → 0.2 | `runtime-probed` (probe 3) |
| Cache consulted by quality/NAV readers | **no** — `qDayRollup` never reads the cache; only `get_grid_status` calls `cachedZoneMean` (moisture) | `source-verified` + probe 2 |
| `cachedFieldRollup`, `staleZoneMean` live callers | **zero** in `src/` (tests only) | `source-verified` |
| `get_field_status` / `get_observation` expose qDay | **no** | `runtime-probed` (probe 1, probe 3) |
| Year-scale evidence | 1,460 ticks / 365 days / grid+zone artifact present; no live 365-day dispatcher year | `artifact` (probe 4) |

## Report contents

- [verification.md](verification.md) — method, evidence classes, live-caller chains, probes, limitations
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact file/symbol fixes
- [01-orientation.md](01-orientation.md)
- [02-warm-the-cache.md](02-warm-the-cache.md)
- [03-dirty-tick.md](03-dirty-tick.md)
- [04-re-read.md](04-re-read.md)
- [05-field-quality.md](05-field-quality.md)
- [06-nav.md](06-nav.md)
- [07-live-callers.md](07-live-callers.md)
- [08-evidence-settlement.md](08-evidence-settlement.md)
- `probes/` — fixed-seed `--seed 1` probe sources and captured outputs

## Method

- Read root `README.md` and the non-test `lat.md` docs named by the prompt:
  `engine-support.md#Zones and spatial readers`,
  `spatial-internals.md#Cell kernels`,
  `spatial-realism.md#Parallel determinism and caching`, plus related
  `spatial-internals#Cell addressing and hashing` and `#Shards and reference close`.
  (`plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were not read.)
- Traced every helper named by the prompt to its live caller in `src/`.
- Ran four fixed-seed `--seed 1` probes (`probes/*.ts` → `probes/*.out`),
  `bun test tests/unit/parallel-rollup-cache.test.ts` (7/7 pass) and
  `bun scripts/bench/parallel-bench.ts --ticks 2 --seed 1` (determinism true).
- No live model provider was invoked and no full 365-day live dispatcher year
  was executed (see [verification.md](verification.md) limitations).