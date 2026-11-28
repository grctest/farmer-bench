# Stage 2 — Drought declaration (drought–pasture failure)

## Intent

`lat.md/events-markets.md` intends an event flag wired into the herd system, with the same drought truth used by observation, forage and bees.

## Verified implementation

- `events.ts:117-125` defines `droughtActiveForState(state, clock)` = `isEventActive(state.events, 'drought', clock.ticks) || state.climate?.regime?.kind === 'drought'`. `source-verified`.
- The herd system calls it (`livestock.ts:354`) and feeds `droughtForageFactor(drought)` into pasture supply (`:421`). `source-verified`.
- Observation calls it (`observe-views.ts:2260`); `forage.ts:593` and `bees.ts:908-918` combine event/regime with the bee dry-streak override. `source-verified`.

## Verdict

**Works.** The prior high-severity authority split is resolved in all four live paths. The only remaining split is the stale `foundation.ts` projection (F1, stage 1), which is a read-tool concern rather than a simulation concern.
