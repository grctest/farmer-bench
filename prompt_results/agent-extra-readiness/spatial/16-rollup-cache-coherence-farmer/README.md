# Prompt: The rollup-cache-coherence farmer

Audit of `prompts/extra-prompts/spatial/16-rollup-cache-coherence-farmer.md` for
the narrow lens: **zone rollup means are invalidated on every dirty tick so
cell changes reach field quality and NAV**. Fixed seed `1`, ruleset
`realism_v1`, re-derived from current source on 2027-01-01 (implementation of
F1–F8 landed on this tree).

## Verdict

**Pass — all findings fixed in the current tree.** The dirty-version cache is
coherent (warm → bump → recompute → hit), field quality reaches NAV through
the direct raster path, and the cache is now consulted by an observability
quality reader (`cachedZoneQDayMean`) as well as `get_grid_status` moisture
means.

- The cache mechanics are correct: `createRollupCache` starts at version 0
  with empty entries; `cachedZoneMean` misses once then hits; `markRollupDirty`
  bumps the version, clears entries, retains one stale generation and forces a
  recompute (probe 2, probe 3).
- A real dirty tick bumps the version: probe 3 warmed at version 4, forced a
  hail dirty day through `advance_one_day`, and read version 8, entries 0,
  `staleEntries` 1, and a recomputed zone mean equal to a fresh `zoneMean`.
- Quality is live and reaches NAV: the Night close writes `gridQuality`
  (`qDayByZone` 0.974717 → 0.969334 across the forced dirty day), and varying
  `qDayByZone` 1 → 0.2 moves `computeNav().growingCrops` 160000 → 32000 cents.
- F1–F8 are implemented: `cachedZoneQDayMean` + `qDayCacheCoherent` on
  `get_grid_status`; field/zone `qDay` on `get_field_status`,
  `get_observation`, `get_zone_detail` and `get_management_zones`; session
  `world` passed to `lastGridTickStats(world)`; pre-first-tick preview (cache
  version/entries + strips + inventory, `closeSkippedReason: "unallocated"`);
  `cachedFieldRollup`/`staleZoneMean`/`rollupCacheVersion` live; dispatcher
  `rollupCache` telemetry reaches `get_observation`; `notifyZoneCommits` is
  session-scoped; `smoke --spatial` and `parallel-bench` exercise the cache.
- Regression tests: `tests/unit/engine/rollup-cache-coherence.test.ts` 8/8 pass
  and `tests/unit/parallel-rollup-cache.test.ts` 7/7 pass.

## Evidence summary

| Check | Result | Evidence class |
|---|---|---|
| Orientation under seed 1 (zones/acres, cache v0/empty) | zones Z-01/Z-02 visible; cache version 0, entries 0, scope `world-2`; pre-tick preview publishes strips + layer inventory + `closeSkippedReason: "unallocated"` | `runtime-probed` (probe 1) |
| Warm the cache | miss → hit at version 0, exact `zoneMean` value | `runtime-probed` (probe 2) |
| Dirty tick bumps and clears | version 4 → 8, bumps 4 → 8, entries 1 → 0, `staleEntries` 1, reason `tick:night:2` | `runtime-probed` (probe 3) |
| Re-read recomputes | 135.752 → 132.652, equals fresh `zoneMean` (`coherent: true`) | `runtime-probed` (probe 3) |
| Field quality moves | `qDay` 0.974717 → 0.969334 after forced dirty day | `runtime-probed` (probe 3) |
| Quality reaches NAV | `growingCrops` 160000 → 32000 cents for `qDayByZone` 1 → 0.2 | `runtime-probed` (probe 3) |
| Cache consulted by quality reader | **yes** — `cachedZoneQDayMean` at the current dirty version; `qDayCacheCoherent: true` | `runtime-probed` (probe 3, smoke) |
| `cachedFieldRollup`, `staleZoneMean`, `rollupCacheVersion` live callers | **yes** — `tools/registry/grid.ts` (`fieldMoistureMm`, `staleZoneMoistureMm`) and `rollupCacheStats` | `source-verified` + probe 2 |
| `get_field_status` / `get_observation` / `get_zone_detail` / `get_management_zones` expose qDay | **yes** | `runtime-probed` (probe 1, probe 3) + unit test |
| Year-scale evidence | 1,460 ticks / 365 days constant present; live 365-day dispatcher year not run (limitation) | `source-verified` (probe 4) |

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
  `bun test tests/unit/engine/rollup-cache-coherence.test.ts` (8/8 pass),
  `bun test tests/unit/parallel-rollup-cache.test.ts` (7/7 pass),
  `bun run farmbench smoke --spatial --seed 1` (qDay cache coherent true) and
  `bun scripts/bench/parallel-bench.ts --ticks 2 --seed 1` (determinism true,
  rollup cache coherence true).
- No live model provider was invoked and no full 365-day live dispatcher year
  was executed (see [verification.md](verification.md) limitations).