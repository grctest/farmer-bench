# Gate 5 — Persistent

**Verdict: Mostly functional (with one year-boundary gap).** Care stamps, bounded yield history,
age, structure condition/resale and removal/harvest year stamps survive ticks, phases and the
day-365 boundary. The skipped-year marker is not written when a bearing year ends with no
harvest; it is only backfilled by a later harvest.

| Trace field | Current source |
|---|---|
| Public tool / action | `prune_perennial_block`, `thin_perennial_fruit`, `record_block_yield`, `harvest_perennial_block`, `remove_perennial_block`, `end_day`/`end_phase`. |
| Handler | `perennialBlockToolEntries`; clock tools (`lat.md/tool-plumbing.md`, committed-artifact). |
| Engine mutation | `applyBlockWork`, `recordBlockYield`, `recordBlockSkippedYear`, `backfillSkippedYears`, `boundedYieldHistory`, `establishBlock`, `removeBlock`. |
| Scheduler / Night caller | `structuresWearNight` (every 30 days), `agronomy.ts` Night stamp (line 1370). |
| Persisted state | `lastPruneYearIndex`, `lastPruneDay`, `lastPruneSeasonStartYear`, `lastThinYearIndex`, `lastThinDay`, `cropLoadPct`, `yieldHistory` (≤4), `establishedYearIndex`, structure `condition`/`resaleValueCents`, `lastPerennialHarvestYearIndex`, `lastPerennialRemovalYearIndex`, `fieldHistory` (≤4). |
| Observation | `perennialBlockView` (ages/years-to-bearing from persisted stamps), `perennialBlockAlerts` window/status. |
| Recovery | A missed season cannot be recovered after its window closes; the next season's paid prune/thin is the only route. |
| Buyer / disposal | A liened lot stays pledged across rollover; lot id `FRUIT-<fieldId>-<year>` is year-scoped. |
| Ledger / NAV | Ledger postings and structure condition survive snapshots/replay via `FarmState` replacement; see gate 9. |
| Evidence class | **source-verified**; no runtime probe. |

### Boundary proof (source-derived)

- **Dormancy wrap** — `careSeasonStartYear(day,355,65,yearIndex)` returns `yearIndex` for days ≥355 and `yearIndex−1` for days ≤65 (`perennial-blocks.ts#careSeasonStartYear`, lines 366–374). A prune on day 355 and one on day 10 of the following calendar year share a season, and `lastPruneSeasonStartYear` (persisted at line 555) makes the once-per-season guard survive New Year.
- **Annual thin** — `lastThinYearIndex === clock.yearIndex` guard (line 585) is crop-year scoped and rolls at day 365.
- **Yield history** — `recordBlockYield` appends and trims with `.slice(-MAX_BLOCK_YIELD_HISTORY)` where `MAX_BLOCK_YIELD_HISTORY = 4` (lines 261, 677–685). Skipped years inserted by `boundedYieldHistory` are dropped first (lines 906–925), protecting the newest real harvest record.
- **Age** — always derived (`yearIndex − establishedYearIndex + 1`), never stored, so it cannot reset silently.
- **Structure** — condition/resale persist in `structures[]` and decay only by `structuresWearNight` (0.5 per 30 days) or damage/repair; no rollover reset.
- **Harvest/removal guards** — `lastPerennialHarvestYearIndex` and `lastPerennialRemovalYearIndex` live on `FieldState`, not the block, so removing and re-establishing a block cannot reuse the year's harvest or re-establish in the removal year (`establishBlock` lines 418–423; `harvestBlock` lines 977–979).
- **Skipped-year gap** — `recordBlockSkippedYear` (lines 854–896) is exported but has **no caller**; `backfillSkippedYears` (lines 932–959) runs only inside `harvestBlock` (lines 1045–1049). A bearing year that ends unharvested keeps `yieldHistory` unchanged until a later harvest. (Finding F-05.)

### Positive / negative regression pair

- **Positive:** carry state from day 360 to day 1 of the next year: `lastPruneSeasonStartYear` is unchanged, `lastThinYearIndex` rolls so a new thin becomes available, `yieldHistory` still holds the same ≤4 entries, structure condition is one 0.5-point step lower on the 30th day, and `lastPerennialHarvestYearIndex` still blocks a second harvest of the prior year.
- **Negative:** a second `prune_perennial_block` in the same dormancy season returns `PRECONDITION_FAILED`; a second harvest in the same crop year returns `ALREADY_HARVESTED`; a second `record_block_yield` with the same advisory flag in the same year is a no-op (registry returns `PRECONDITION_FAILED` because state is unchanged); a duplicate skipped-year marker collides (lines 877–883).
