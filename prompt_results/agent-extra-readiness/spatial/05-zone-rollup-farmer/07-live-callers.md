# 07 — Live callers

## Scope

Find live callers of `qDayRollup`, `zoneCropValues` and `rollupZoneScalars`;
are any reached from a tick or scoring path, or only from tests?

## What works

| Helper | Live caller chain | Reachable from a tick / scoring? |
|---|---|---|
| `spatial-nutrients-spray-health.ts#qDayRollup` | `grid-tick.ts#closeNightChunks` (1489) ← `applyGridTickToState` (1577) ← `agronomy.ts:2467` | **Yes — tick**, writes `state.gridQuality` |
| `realism/zone-nav.ts#zoneCropValues` | `scoring.ts#cropAssetValues` (1580) ← `defaultPricers.cropValues` (330) ← `collectRawSums` (904) ← `computeNav` / `scoreFarmRun` (1408) | **Yes — scoring** |
| `field-zones.ts#rollupZoneScalars` | `field-zones.ts#describeFieldZones` (555) ← `createFieldZones` (493 self-check) and `define_management_zones` (`advanced-systems.ts:2860`), whose response drops `scalars` | **No** — computed and discarded |
| `spatial/parallel/rollup-cache.ts#createRollupCache` | `grid-tick.ts#GridWorld` (356), `globalRollupCache` (252), dispatcher session `gridWorld.rollupCache` | **Yes — tick cache** (memo only) |
| `spatial/grid-tick.ts#gridQualityFactorFor` | `crop-completion.ts:1434`, `crop-completion-harvest.ts:735`, `observe-views.ts:4306` | **Yes — harvest/settlement** |
| `engine/observe.ts#buildObservation` | dispatcher observation tools | **Yes — observation**, but no grid quality |

## What is broken or missing

- **`qDayForCell` has no live caller.** `rg -n "qDayForCell" src/` returns only its declaration; the live cell close is `kernels.ts#closeDayCell` (grid-tick.ts:1440). It is test-only.
- **`rollupZoneScalars` has no agent-visible effect.** It is called only by `describeFieldZones`, and the one agent-facing caller (`define_management_zones`) reads only `.zones`; `get_management_zones` uses a separate seam with no scalars.
- **`zoneCropValues` is live, but its per-zone breakdown sibling is stale.** `zoneGrowingLines` is not wired to the grid quality factor (F-02), so the audit view does not match the scoring path.

## Evidence

- `rg -n "qDayRollup|qDayForCell|zoneCropValues|rollupZoneScalars|createRollupCache" src/`.
- `probes/probe-02-rollup-weighted.seed1.out` (cache memo-only).
- `probes/probe-03-live-zone-nav.seed1.out` (live tick + scoring).
- `probes/probe-01-orientation.seed1.out` (no quality read path).

## Fix

Wire `qDayForCell` or remove it; surface `rollupZoneScalars.scalars` in `get_management_zones`; apply `gridQualityFactorFor` in `zoneGrowingLines`.

