# Stage 3 - Lay response

Does `layerLayMultiplier` change the daily egg count from the persisted light hours and molt state?

**Verdict: Fully functional.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `layerLayMultiplier` and `layerProductionFactor` are exported. |
| Reachable | Yes | Called by the live livestock tick. |
| Executed | Source-verified | `src/farmbench/engine/livestock-tick-helpers.ts:344-347`, `542-550`. |
| Effective | Yes | The multiplier scales the per-phase egg accrual. |
| Observable/recoverable | Yes | Lay multiplier is published; light and molt actions change it. |
| Settled/durable | Yes | Product units accrue on the herd seam. |
| Repeatable/economical | Yes | Applies every phase. |

## Per-stage trace

- **Tool/schema:** no direct lay tool; `manage_poultry` light/molt actions are the controls.
- **Registration/availability:** `manage_poultry` and livestock collect.
- **Handler:** `layerLayMultiplier` (`src/farmbench/engine/poultry.ts:466`); `layerProductionFactor` (`src/farmbench/engine/poultry.ts:507`).
- **Engine mutation:** `lightFactor = clamp((light - 10)/(14 - 10), 0, 1)`; multiplied by shell factor and age factor (`src/farmbench/engine/poultry.ts:470-478`). `layerProductionFactor` replaces the multiplier with `0.15` for a batch carrying a molt stamp (`src/farmbench/engine/poultry.ts:525-533`). The resulting multiplier scales `dailyProductUnitsPerHead` in the per-phase egg accrual (`src/farmbench/engine/livestock-tick-helpers.ts:542-550`).
- **Scheduler/Night caller:** livestock tick, every phase.
- **Persisted state/invariants:** `photoperiodHours`, `moltDay`/`moltYearIndex`, `shellQualityPct`, and placement stamps are read from persisted batch state.
- **Observation/alert:** lay multiplier and laying head are in the herd status egg block (`src/farmbench/engine/observe-alerts.ts:3133-3137`).
- **Ledger/NAV:** accrued `productUnits` become saleable inventory only on collection; see Stage 4.
- **Source symbols:** `layerLayMultiplier`; `layerProductionFactor`; `layerAgeFactor`.
- **Evidence class:** source-verified.

## What works

This is the live light-to-production seam. Light hours move the multiplier from zero at 10 h to full at 14 h, molt stamps cut it to 0.15, and the daily egg accrual consumes the combined value. It is not a display-only calculation.
