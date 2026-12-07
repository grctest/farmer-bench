# Stage 3 — Advisory kernel

Requirement: `sprayDepositCell` must have no live system caller that produces tissue damage.

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Exposed | `sprayDepositCell` (`src/farmbench/engine/spatial/kernels.ts:201`) | source-verified |
| Reachable | **Live grid path:** `applyGridTickToState` → called from `src/farmbench/engine/agronomy.ts:2208`; enabled when a field has `gridRef` and `zones` (`src/farmbench/engine/spatial/grid-tick.ts:328-332, 1067`) | source-verified |
| Executed | Called in the per-cell loop (`grid-tick.ts:785-789`) | source-verified |
| Effective | Its `damage` output is accumulated into `layers.damage01`, which lowers `physicalQuality` (`grid-tick.ts:791-797`) | source-verified |
| Observable | Damage feeds quality accumulation and harvest settlement | source-verified |
| Settled/durable | `layers.damage01` persists in the grid layers | source-verified |
| Repeatable/economical | Every grid tick re-accumulates damage | source-verified |

## Trace

The design doc is explicit: `sprayDepositCell` "is advisory-only — no live engine system calls it, unlike the water/nutrient/quality kernels used by the grid tick" (`lat.md/spatial-internals.md:13`). The code contradicts this. The grid tick calls it (`grid-tick.ts:785`), writes deposit (`790`) and caps damage into `layers.damage01` (`791-794`). `applyGridTickToState` is invoked from `agronomy.ts:2208`, so this is not a test-only helper. The repository's own authority map also records it as called "on the live grid path to deposit spray and accrue cell damage" (`src/farmbench/validity/authority-map.ts:102-109`) and lists it in `VERIFIED_LIVE_ENGINE_CALLS` (`authority-map.ts:160-168`) — directly contradicting `spatial-internals.md`.

Finding: **H1** in [findings-and-fixes.md](findings-and-fixes.md).
