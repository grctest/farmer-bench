# Stage 7 — Live caller

**Question (prompt §3.7).** Find the live caller of the strip builder; do Night close and zone means
actually consume these strips?

## Live caller chains (source-verified)

**Settlement chain (row strips):**

1. `src/farmbench/runner/dispatcher.ts#createSession` builds `gridWorld` (:431) and assembles
   systems with it (:455, :466); `src/farmbench/engine/systems.ts#createStandardSystems` passes
   `gridWorld` into `createAgronomySystem` (:175–181).
2. `src/farmbench/engine/agronomy.ts#createAgronomySystem` calls
   `applyGridTickToState(withInventory, seed, completedClock, { world: options.gridWorld })` at the
   tail of the Agronomy slot (:2259–2265), after scheduler and before livestock per
   `lat.md/spatial-internals.md` (:5).
3. `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState`: at Night (:1692) it calls
   `closeNightChunks` (:1714–1726), which derives zone cell lists from
   `#zoneStripsForField` (:1357–1380, cached by zone signature :1351–1355) and feeds `qDayRollup`
   (:1482). The result is written into `state.gridQuality.fields[fieldId]` (:1733–1740, :1861–1863).
4. `src/farmbench/engine/crop-completion.ts` :1429, `src/farmbench/engine/crop-completion-harvest.ts`
   :658 and `src/farmbench/engine/observe-views.ts` :3003 call
   `grid-tick.ts#gridQualityFactorFor` (:274–287), which reads that `state.gridQuality` — so grid
   close genuinely reaches harvest quality/NAV, not just diagnostics.

**Advisory chain (zone means):**

- `src/farmbench/engine/spatial/layers.ts#zoneMean` (:249–271) is called only by
  `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedZoneMean` (:153–172, call :167).
  `cachedZoneMean`'s only live caller is
  `src/farmbench/tools/registry/grid.ts#liveGridSummary` (:72–79), the `get_grid_status` reader.
- `src/farmbench/engine/spatial/layers.ts#fieldRollup` (:277–293) is called only by
  `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedFieldRollup` (:177–191), which has
  **no live caller** in `src/` (only `tests/unit/parallel-rollup-cache.test.ts` :16, :97–108).
  A repo e2e spec (`ux_playwright/specs/extra-prompts/spatial/16-rollup-cache-coherence-farmer.e2e.ts`
  :148) independently describes the cache as telemetry-only.

## Verdict on the prompt's question

- Night close **does** consume the strips (`closeNightChunks` → `zoneStripsForField` → cell lists
  → `qDayRollup` → `state.gridQuality` → `gridQualityFactorFor` → harvest/NAV).
- The documented `zoneMean`/`cachedFieldRollup` "acres-weighted zone/field rollup" does **not** reach
  settlement; `zoneMean` is advisory-only via `get_grid_status` and `cachedFieldRollup` is dead.
  This is finding F3 (Medium). `lat.md/spatial-realism.md#Parallel determinism and caching` (:37)
  names both as live memoized rollups, which overstates reachability.
- Coverage still maps zones to columns (`work-orders.ts#coverageColumnSlices`), so the live caller
  of the strip builder is disjoint from the live caller of coverage. F1 (High).

## How to fix

Route `closeNightChunks`/`gridQualityFactorFor` through `cachedFieldRollup` (or drop the dead helper
from the public surface and docs), and unify coverage with the strip builder (F1).

**Docs:** `lat.md/engine-support.md#Zones and spatial readers` (:69–75),
`lat.md/tool-plumbing.md#Grid observability tool#Live grid summary` (:101–107).
**Runtime:** not re-probed.
