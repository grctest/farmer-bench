# Gate 5 — Persistent

**Gate:** care stamps, `yieldHistory` (≤4), block age, structure condition/resale, provisional tags and
unharvested status survive their documented boundaries (tick, phase, crop-year, day 365/730).
**Verdict: PASS; unharvested status has no persisted marker at skip time (F6).**

| Trace element | Record |
|---|---|
| Public tool/action and schema | All perennial mutations; persistence is asserted on the next read (`get_perennial_status`, `get_field_status`, `get_inventory`). |
| Registration/availability predicate | n/a (state fields). |
| Handler | `perennialBlockToolEntries`; invariant hub `assertStateInvariants` on each validated tick. |
| Engine mutation | Writers: `establishBlock`, `applyBlockWork`, `thinFruit`, `harvestBlock`, `recordBlockYield`, `recordBlockSkippedYear`, `recordBlockWinterInjury`, `recordBlockDiseasePressure`, `removeBlock`, `structuresWearNight`. No writer resets a block at year rollover. |
| Scheduler/Night caller | Monthly wear and Night frost stamp; clock rollover advances `yearIndex` without touching block fields. |
| Persisted state | `establishedYearIndex`, `establishedDay`, `trainingSystem`, `cropLoadPct`, `yieldHistory[]`, `lastPruneYearIndex/Day/SeasonStartYear`, `lastThinYearIndex/Day`, `frostInjuryPct`/`lastFrostInjuryYearIndex`, `diseasePressurePct`/`lastDiseaseYearIndex`, `lastPerennialHarvestYearIndex`, `lastPerennialRemovalYearIndex`, structure `condition`/`resaleValueCents`/`fullResaleValueCents`. |
| Observation/alert | The same fields are read back by `perennialBlockView` and `get_perennial_status`; the invariant hub bounds them (`src/farmbench/engine/state/invariants-extra.ts`, block check: published crop id/training system, day 1–365, load 0–100, ≤4 bounded history records). |
| Recovery action | n/a (persistence). |
| Buyer/disposal gate | Lot tags survive until the lot is consumed by sale or disposal. |
| Ledger/NAV settlement | Structure and lot persist in NAV across the boundary. |
| Exact source symbol | `src/farmbench/engine/perennial-blocks.ts#careSeasonStartYear`, `#lastPruneSeasonStartYear`, `#boundedYieldHistory`, `#backfillSkippedYears`; `src/farmbench/engine/state/invariants-extra.ts` (block invariant). |
| Evidence class | source-verified. |

## Evidence notes

- The prune season identity (`lastPruneSeasonStartYear`) exists precisely so a day-355 prune still counts on day 10 of the next year: `careSeasonStartYear` returns the season's start year, not the calendar year.
- `MAX_BLOCK_YIELD_HISTORY` is 4 and the invariant rejects more; history insertion is year-ordered and skipped markers are trimmed first.
- The structure's `condition`/`resaleValueCents` persist and keep decaying 0.5 points every 30 days; `fullResaleValueCents` is stamped on the first condition write and read by both NAV and removal.
- The provisional lot tags are ordinary lot fields and survive until the lot is consumed; no Night pass rewrites the lot.
- **Gap:** there is no persisted "unharvested" marker at the moment a bearing year is skipped. `recordBlockSkippedYear` has no caller; the marker appears only if a later `harvestBlock` backfills it. A block removed after a skipped year leaves no skip record (F6).
- No source writer resets care stamps, history, age, condition, provisional tags or harvest marks at day 365/730; the year boundary only changes `clock.yearIndex`/`day`. This is a source-derived assertion, not a replay probe.
