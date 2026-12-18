# Gate 5 — Persistent (cherry)

Verdict: **Partial.** Care stamps, age, structure condition, injury and history survive ticks,
phases and year rollover; the unharvested-year status is not persisted until a later harvest.
Evidence: source-verified; no runtime probe.

Run identity: seed 1, `standard`, `full`, `herd`, `baseline`, `standard`, `pragmatist`, 365/730 days.
Runtime **not re-probed**.

## Trace tuple

| Required item | Cherry block evidence |
|---|---|
| Public tool/action and schema | all seven block tools plus `get_perennial_status` |
| Registration/availability predicate | no availability gate; `M/A/E` / `*` |
| Handler | `perennialBlockToolEntries` |
| Engine mutation | `applyBlockWork`, `harvestBlock`, `removeBlock`, `recordBlockWinterInjury` |
| Scheduler/Night caller | Agronomy Night pass (injury), Night structure wear (30-day), Night wellbeing reset |
| Persisted state | `perennialBlock` record, structure, field stamps, `fieldHistory`, inventory |
| Observation/alert | block view, prune/thin/frost/harvest alerts, NAV |
| Recovery action | paid prune/thin/harvest/sell/remove |
| Buyer/disposal gate | grade + lien |
| Ledger/NAV settlement | ledger postings persist in state; snapshots hash `FarmState` |
| Exact source symbol | `lastPruneSeasonStartYear` (`perennial-blocks.ts:61-69`), `careSeasonStartYear` 366-374, `lastPruneSeasonStartYear` reader 377-395 |
| Evidence class | source-verified |

## Persistence assertions

| Field | Survives | Evidence |
|---|---|---|
| `perennialBlock.cropId/trainingSystem/establishedYearIndex/establishedDay` | every tick, phase and year boundary | plain `FarmState` field, `field-state.ts:292-303`; no reset writer exists |
| `cropLoadPct` | year boundary until re-thinned | only `thinFruit` writes it (`:595-608`); no seasonal reset |
| `lastPruneYearIndex/Day/SeasonStartYear` | year boundary | once-per-season guard is wrap-aware: a prune on day 355 year 0 and day 10 year 1 are season 0; day 355 year 1 opens season 1 (`careSeasonStartYear`, `:366-374`; reader `:377-395`) |
| `lastThinYearIndex/Day` | year boundary | guard is `lastThinYearIndex === clock.yearIndex` (`:585`); the thin window 105-165 does not wrap |
| `yieldHistory` (≤4) | year boundary | bounded by `MAX_BLOCK_YIELD_HISTORY = 4` (`:261`); `backfillSkippedYears` reconstructs past bearing gaps at the next harvest (`:932-959`) |
| `frostInjuryPct` / `lastFrostInjuryYearIndex` | year boundary until prune | cleared only by `pruneBlock` (`:556-559`) or overwritten by a later frost (finding C4) |
| structure `condition`/`resaleValueCents`/`fullResaleValueCents` | year boundary | 30-day Night wear (`structure-wear-night.ts:21-32`); repair/removal are the only other writers |
| `lastPerennialHarvestYearIndex`, `lastPerennialRemovalYearIndex` | forever | field-level stamps, never cleared (`:78-90`, `:1081-1088`, `:1414`) |
| unharvested-year status | **not persisted** until a later harvest | no marker is written when a bearing year passes without harvest; `recordBlockSkippedYear` has no caller (finding C5) |

## Year-boundary checks (source-derived, not executed)

At day 365/730:

- No code resets `perennialBlock`, `yieldHistory`, `cropLoadPct`, `frostInjuryPct`, structure
  condition or the field harvest/removal stamps. The clock simply advances `yearIndex`
  (`clock.ts:92-127`), so the next year's age is one higher and the prune season advances at day 355.
- The skipped-year marker is only written by `backfillSkippedYears` inside a later `harvestBlock`
  (`:932-959`), so across the boundary an unharvested cherry year leaves no observable state until a
  harvest that cannot happen inside the audited horizons.
- `get_perennial_status` and `perennialBlockView` recompute from persisted fields, so a restored
  snapshot shows the same age/stamps/condition.
