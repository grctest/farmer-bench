# Stage 7 — Live callers

Question: which named helpers are reached from a tick/scoring path or only from tests?

| Symbol | Production caller chain | Status [source-verified] |
|---|---|---|
| `qDayForCell` (`spatial-nutrients-spray-health.ts:1164`) | `kernels.ts#closeDayCell` ← `grid-tick.ts:761` ← `closeNightChunks` ← `applyGridTickToState:861` ← agronomy ← `runTick` | **Live** |
| `qDayRollup` (`:1198`) | `grid-tick.ts:788` ← Night close | **Live** |
| `zoneCropValues` (`realism/zone-nav.ts:20`) | `scoring.ts#cropAssetValues:1103` ← `computeNav` / `scoreFarmRun` | **Live** (stale prior claim fixed) |
| `rollupZoneScalars` (`field-zones.ts:249`) | `field-zones.ts:544` zone view; tests | **Live in view** |
| `createRollupCache` (`parallel/rollup-cache.ts:54`) | `grid-tick.ts:256` default world cache; global cache | **Live** |
| `cachedZoneMean` (`rollup-cache.ts:133`) | `tools/registry/grid.ts:60` (`liveGridSummary`) | **Live** (read path only) |
| `cachedFieldRollup` (`rollup-cache.ts:163`) | no production caller | **Unwired (F3)** |
| `scoreFarmRun` (`scoring.ts:968`) | runner/facade scoring paths | **Live** |
| `buildObservation` / schema fallbacks | agent read surface | **Live but no zone-quality fields (F2)** |

## Verdict

The core rollup chain is live: cell qDay → zone/field quality → crop completion → zone crop value → NAV. The memoization layer covers only read-path zone means; `cachedFieldRollup` is unused, and no tool exposes the quality values an agent would need to audit the rollup.

## Fix

Use `cachedFieldRollup` in `closeNightChunks`/`cropAssetValues` if memoization is intended there, or remove it; expose quality fields through tools (F2); keep the stale "test-only zoneCropValues" claim out of future audits.
