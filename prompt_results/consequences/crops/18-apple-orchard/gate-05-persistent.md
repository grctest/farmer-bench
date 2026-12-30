# Gate 05 — Persistent

| Trace field | Value |
|---|---|
| Public tool/action and schema | All perennial mutations plus `get_perennial_status`/`get_perennial_profiles`; rollover is driven by `end_phase`/`end_day` (clock). |
| Registration / availability predicate | Mutations `M/A/E`; reads `*`. |
| Handler | Perennial handlers and the clock dispatcher (`invokeToolCore`). |
| Engine mutation | Persisted block stamps, `yieldHistory`, `lastPerennialHarvestYearIndex`, `lastPerennialRemovalYearIndex`, `fieldHistory`, structure `condition`/`resaleValueCents`/`fullResaleValueCents`. |
| Scheduler / Night caller | Agronomy Night (frost stamp), `structuresWearNight` (monthly −0.5 condition). |
| Persisted state | `yearIndex` increments and `day` resets to 1; no perennial field is reset. |
| Observation / alert | Alerts recompute from persisted state on the next observation. |
| Recovery action | Normal care in the new year: prune, thin, harvest, remove. |
| Buyer / disposal gate | Unchanged. |
| Ledger / NAV settlement | Unchanged; no year-boundary ledger or NAV write for the block. |
| Source symbols | `establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock`, `removeBlock`, `recordBlockYield`, `recordBlockSkippedYear`, `winterInjuryStampedField`, `structuresWearNight`, `advanceClock` (`engine/clock.ts`) |
| Evidence class | **source-verified** |

## Persistence proof (source-derived)

- **Care stamps**: `lastPruneYearIndex`, `lastPruneDay`, `lastPruneSeasonStartYear`,
  `lastThinYearIndex`, `lastThinDay` are block fields. The clock rollover at
  `src/farmbench/engine/clock.ts` (line 139) returns `{ yearIndex: yearIndex + 1, day: 1 }` and
  writes nothing to a field or block, so every stamp survives.
- **Yield history**: `yieldHistory` is capped at `MAX_BLOCK_YIELD_HISTORY = 4`; it is never
  cleared at rollover. Entries are filtered for biennial means by
  `advisory !== true && skipped !== true`.
- **Age**: `ageYears = yearIndex − establishedYearIndex + 1`; it increases at rollover by
  construction and is never written.
- **Structure condition/resale**: `condition`, `resaleValueCents` and `fullResaleValueCents`
  survive rollover; the 30-day wear pass continues into the next year.
- **Unharvested status**: derived from the absence of a real `yieldHistory` row for the current
  year and from `lastPerennialHarvestYearIndex`; it persists across rollover, and no automatic
  harvest or write occurs.
- **Frost/disease/load**: `frostInjuryPct`, `lastFrostInjuryYearIndex`, `diseasePressurePct`,
  `lastDiseaseYearIndex` and `cropLoadPct` persist until a paid prune (frost only) or a new thin.
- **Day-365/730 no-reset check**: nothing in the year-boundary path resets care stamps, history,
  age, condition, resale or unharvested status.
- **Snapshot/replay**: `FarmState` persists the block and structure in plain JSON; the seeded
  factor is deterministic for a given seed/day/field (`uniform(seed, 'agronomy.yield_noise', day,
  phase, 0)`, phase from `rngPhaseCoordinate(yearIndex, 'night', 'perennial', field.id)`).

## Gap

- **Skipped-harvest marker is not written at rollover.** `recordBlockSkippedYear` has no live
  caller, so a bearing year that passes unharvested leaves no `{skipped:true}` row until a later
  harvest backfills it through `backfillSkippedYears` (C6). The observable `yieldHistory` gap is
  therefore not persisted at the boundary itself.
- **Advisory eviction**: `recordBlockYield` appends then `slice(-4)` without preferring real
  entries, so an advisory row can evict the oldest real row (C11).

## Gate verdict

**Partially functional.** Every existing care/history/condition field survives rollover and replay
without a reset; the skipped-year marker and advisory-eviction paths are the two persistence gaps.
