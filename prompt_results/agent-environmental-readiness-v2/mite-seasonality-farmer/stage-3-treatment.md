# Stage 3 — Treatment (mite-seasonality farmer)

**Purpose.** Does `manage_bees treat` reduce mites and impose a withdrawal period?

## What works

`manageBeesTreat` (`registry-livestock-bees-actions.ts:449-725`) consumes a `mite-treatment` dose, refuses treatment when supers are on unless `force` (`:481-495`), applies `mite_immediate_efficacy=0.83` immediately (`:558-560,620-626`), and sets `honeyWithdrawalUntilTick = ticks + (mite_treatment_days + mite_post_treatment_withdrawal_days)*4 = 56 days` (`apiary.json:20-22`; `:561-564`). The tick handles cumulative efficacy (`:1207-1241` in `bees.ts`) using `mite_cumulative_efficacy=0.92`. Explicit `efficacy`/`withdrawalDays` args are ignored in favour of catalog truth (`:536-538`). `source-verified`; `lat.md/livestock.md#Apiary`.

## What is broken / missing

No open finding. **F39-04 is resolved** — `get_bee_treatment_guard` now surfaces `withdrawalDaysRemaining`/`lotHoldActive`/`honeySaleBlocked`, so the exact sale-block timing is perceivable. `source-verified`.

## How to fix

No treatment fix required.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **fully functional** against current source: Efficacy + withdrawal applied. Works. Governing symbols re-verified in `src/`: `normalizeCalibratedSpeciesId`, `DROUGHT_DEARTH_SEVERITY`. Leading caveat: [Medium] the mite alert still fires all summer at any load and the quality tool omits seasonality.
