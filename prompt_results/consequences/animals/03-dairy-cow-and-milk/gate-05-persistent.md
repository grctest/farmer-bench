# Gate 5 - Persistent

Prompt `03-dairy-cow-and-milk` | Evidence: **source-verified**; no runtime probe.

## Trace tuple

- **Public tool/action and schema**: any dairy mutation, then `get_herd_status` /
  `get_dairy_status` after ticks, phases and the day-365 rollover.
- **Registration/availability predicate**: as gate 1.
- **Handler**: `advanceHerdForTick`, `observe-views.ts#herdDetailView`.
- **Engine mutation**: Night increments `lactationDay`; SCC decay; tank physics every phase.
- **Scheduler/Night caller**: `createLivestockSystem`.
- **Persisted state**: `lactationDay`, `scc`, `mastitis`, `missedMilkings`, `tankTempC`,
  `milkHoldUntilTick`, `treatments`, `treatmentPrecision`, `breeding`, `daysOpen`,
  `lastMilkYear/Day`, `productUnits`, `productSpillSourceId`, `incident`, `movements`,
  and milk-lot `milkFatPct`/`milkProteinPct`/`scc`/`grade`/`netPriceMultiplier`/`origin`.
- **Observation/alert**: `milkHold`, `withdrawalClocks`, `parlourCrew`, `dumpShare`.
- **Recovery action**: treatment, screen, cooler, dry-off, cull.
- **Buyer/disposal gate**: reads the persisted fields at sale.
- **Ledger/NAV settlement**: lot book value and herd value persist in NAV.
- **Exact source symbol**: `src/farmbench/engine/state/herd-state.ts#HerdState`; absolute-day
  ordinals in `care.ts#daysSince` (`yearIndex * 365 + day`).
- **Evidence class**: source-verified.

## What survives boundaries

- **Tick/phase**: tank temperature and product units persist between the four phases; only the
  dairy day counter and `milkingsToday` reset at Night.
- **Day**: SCC, mastitis, treatments and tank temperature carry; `missedMilkings` is recomputed
  but the field persists.
- **Year (day 365)**: none of the dairy fields is reset by the rollover. Calendar comparisons use
  absolute ordinals (`yearIndex * 365 + day`), so care ages, withdrawal and hold clocks keep
  counting. Calving is the only reset of `lactationDay`/`scc`/`mastitis`/`missedMilkings`, and it
  is a biological event (`advanceHerdGestation`), not a boundary bypass.
- **Records**: milk lots keep their collection-time quality, so a later herd SCC change cannot
  regrade them; movement history is capped at `HERD_MOVEMENT_CAP = 256` with the earliest
  purchase row retained.
- **Limits**: `treatments` has no retention cap (only `treatmentPrecision` is sliced to 16), so
  a long run keeps every course; this is retention, not a reset. `milk` observation components
  never appear because `componentTestYearIndex/Day` is never written (finding `DC-12`).

Result: **PASS** (no silent year-boundary reset).
