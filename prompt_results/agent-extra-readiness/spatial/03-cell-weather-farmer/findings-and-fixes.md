# Findings and fixes — cell-weather farmer

Severity: Critical → High → Medium → Low. Every finding cites a file/symbol with live caller chain or a `--seed 1` probe actually run.

---

## F1 — High: `driftExposure01` has no consumer

**Source:** `src/farmbench/engine/spatial/weather-field.ts#cellDelta:144-148` computes and returns `driftExposure01` from a downwind-edge mask; a repo-wide grep finds no consumer in `src/farmbench`. `grid-tick.ts#updateDirtyChunks:638` debits physical quality for hail only, and `kernels.ts#sprayDepositCell:201` is unwired.

**Runtime probe:** `pure.ts` returned `driftExposure01: 0` at the sampled cell; the value exists in the delta type but never reaches a price.

**Fix:** pass `delta.driftExposure01` into the grid spray deposit path (as `driftRetention` complement) and into any downwind spray outcome; add a seeded test asserting changed spray damage with drift exposure on vs off.

---

## F2 — Medium: per-cell weather and quality are not observable through tools

**Source:** `tools/registry/grid.ts#liveGridSummary:39-75` returns only `cellM`, `checksum`, `moistureMm`, `zoneMoistureMm`; grep for `gridQuality|qDayByZone|nutrientQByZone` under `src/farmbench/tools/` → zero matches; `buildObservation` has no grid-weather view. `get_grid_status` returns null liveGrid without `gridWorld`/`seed`/`rollupCache` context (`grid.ts:43-49`).

**Fix:** publish deltas/accumulator means and quality fields in `liveGridSummary` and `buildObservation`; include the LOD notice's chosen `cellM`.

---

## F3 — Medium: 1 m realism season not completed in audit budget

**Source:** `bun run farmbench run --seed 1 --ruleset realism_v1 --cellM 1` was terminated by SIGTERM after 300 s (no completed output). Geometry probe: 161,800 cells × 18 layers, 52 chunks, 1460 ticks (`pure.ts`).

**Impact:** no runtime-probed full-season grid-weather evidence at the persona's 1 m fidelity.

**Fix:** use `--cellM 5` for the scripted season probe, or reduce per-tick work by skipping clean chunks more aggressively; publish a per-tick performance budget in `lat.md/spatial-realism.md#Grid truth`.

---

## F4 — Low: audit premise about `cellWeatherInputs` is stale

**Source:** `weather-field.ts#cellWeatherInputs:156-171` is called at `grid-tick.ts:575-580` inside `updateDirtyChunks`. The module header (`weather-field.ts:11-13`) says it is the live realism helper.

**Fix:** correct the premise; no source change. Keep a regression test asserting the call survives refactors.

---

## F5 — Low: grid spray kernel and `standardCellWeatherFor` lack production callers

**Source:** `kernels.ts#sprayDepositCell:201` — no caller; `weather-field.ts#standardCellWeatherFor:193-251` — no caller in `src/farmbench`. `convectiveRainCorrelation` is used as a coefficient (`weather.ts:752`, `tools/registry/quotes.ts:904`), not as a storm generator.

**Fix:** wire or remove both helpers; keep documentation precise about correlation-only semantics.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | `driftExposure01` computed but never priced |
| F2 | Medium | No tool exposes per-cell weather or qDay outcomes |
| F3 | Medium | 1 m realism 365-day run exceeded 300 s budget |
| F4 | Low | Prompt's "unwired `cellWeatherInputs`" premise is stale |
| F5 | Low | `sprayDepositCell` and `standardCellWeatherFor` unwired |

**Blockers to the lens:** the live `cellDelta → cellWeatherInputs → moisture/thermal/hail → qDay → crop/NAV` chain is real and probed; the blocking gaps are spray drift (F1) and observability (F2), with performance (F3) limiting full-season evidence.
