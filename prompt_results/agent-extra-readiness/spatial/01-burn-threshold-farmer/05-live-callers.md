# Stage 5 — Live callers

Question: which named helpers are reached from tool-driven work orders versus tests only?

| Symbol | Production caller chain | Status [source-verified] |
|---|---|---|
| `burnFactorsForSoil` (`spatial-nutrients-spray-health.ts:254`) | `crop-nutrients.ts:292` ← scalar uptake; `kernels.ts:155` ← `grid-tick.ts:599` ← `applyGridTickToState:930` ← agronomy ← `runTick` | **Live** |
| `spatialNutrientSprayThresholdTable` (`:117`) | none outside definition/comments and tests | **Unwired (F3)** |
| `N_BURN_FLOOR`, `PK_BURN_RATIO_TRIGGER`, `SPRAY_OVER_RATE_TRIGGER` (`:79,88,100`) | consumed by `burnFactorsForSoil`, `sprayDamageForDeposit`, table, `crop-operations.ts:74,811` | **Live** |
| `qDayForCell` (`:1164`) | `kernels.ts#closeDayCell` ← `grid-tick.ts:761` Night close; direct tests | **Live** |
| `qDayRollup` (`:1198`) | `grid-tick.ts:788` ← `closeNightChunks:861` ← `applyGridTickToState` | **Live** |
| `workedFraction` (`coverage.ts:92`) | `work-orders.ts:1014` (mask sanity note only) | **Live but not fed to rollup (F2)** |
| `buildObservation` (`observe.ts`) | dispatcher/agent read path | **Live, but no qDay fields (stage 1)** |
| `applyFertilizerToZones` (`:523`) | `crop-zone-commit.ts:549` ← `applyZoneDECommit` ← `scheduler/index.ts:1000` ← work-order zone completion | **Live into zoneSoils only (F1)** |
| `applyCropNutrientUptakeToCell` (`:314`) | tests only | **Unwired** |
| `sprayDepositCell` (`kernels.ts:201`) | tests only; grid physical-quality debit is hail-only at `grid-tick.ts:638` | **Unwired** |

## The F1 bridge gap [source-verified]

Tool chain: `fertilise_field` / `start_work_order` → `scheduler/index.ts:1000 applyZoneDECommit` → `crop-zone-commit.ts:547-557 applyFertilizerToZones` → `writeZonePlots` → `field.zoneSoils[zoneId]`. Grid chain: `grid-tick.ts#updateDirtyChunks:601` reads `layers.nitrogenKgHa[cellIndex]`. A repo-wide grep for `nitrogenKgHa[` shows writes only at `layers.ts:109` (allocation fill) and `layers.ts:150-152` (`seedSoils`) — **no production write from zone applications**. The two chains never join, so an over-rate tool application cannot change a cell burn factor.

## Fix

In `applyZoneDECommit`/`writeZonePlots`, map covered `zoneSoils` deltas onto `gridEntryFor(...).field.layers` via `zoneStripsForField`, mark chunks dirty, and let the existing kernel compute burn. Add a tool-driven integration test asserting cell N and a burn factor change after a fertilize order completes.
