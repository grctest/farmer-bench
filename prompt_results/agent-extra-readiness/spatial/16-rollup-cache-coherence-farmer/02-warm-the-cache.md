# Stage 2 — Warm the cache

Reading a zone mean through the cached entry point must miss once and then hit at the current version.

## What works

`cachedZoneMean` (`parallel/rollup-cache.ts:133-156`) keys by `${scope}|${field}|${zone}|${layer}|v${version}` (`:117-125`), stores the computed `zoneMean`, and increments hit/miss counters. Its live caller is `liveGridSummary` in `get_grid_status` (`tools/registry/grid.ts:60`), which makes the tool a genuine cache warmer.

## What is broken or missing for an AI agent

The only warmable layer exposed is `moistureMm`; no tool warms a quality or nutrient zone mean, so an agent cannot observe coherence for the channels that reach NAV.

## How to fix it

Generalize `liveGridSummary` to accept a `layer` argument (default `moistureMm`) restricted to `LAYER_NAMES`, and expose hit/miss counters in the tool result.

## Evidence

[runtime-probed] harness `cacheWarm`: m1=m2=25.798…, `misses:1, hits:1`. [source-verified] caller chain `get_grid_status` → `cachedZoneMean` → `zoneMean`.
