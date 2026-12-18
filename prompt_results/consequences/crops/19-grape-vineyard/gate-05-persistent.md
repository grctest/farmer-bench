# Gate 05 — Persistent

Verdict: **Pass** (all documented seams survive ticks, phases and year boundaries; one caveat — the skipped-year marker's only writer is a later harvest, so an unharvested year that is never revisited leaves no explicit marker).

Evidence: source-verified (no probe).

## Trace tuple

| Field | Value |
|---|---|
| Public tools | Any care/harvest/sale/removal tool; `advance_one_day`/`end_day` for rollover. |
| Engine symbols | `careSeasonStartYear` (366-374), `lastPruneSeasonStartYear` (376-395), `recordBlockYield` (648-688), `recordBlockSkippedYear` (854-896), `boundedYieldHistory` (906-925), `backfillSkippedYears` (932-959), `structuresWearNight` (finance/structure-wear-night.ts:15-32). |
| Persisted state | Care stamps (`lastPruneYearIndex`, `lastPruneDay`, `lastPruneSeasonStartYear`, `lastThinYearIndex`, `lastThinDay`), `cropLoadPct`, `yieldHistory` ≤4, `frostInjuryPct`/`lastFrostInjuryYearIndex`, `diseasePressurePct`, structure `condition`/`resaleValueCents`, `field.lastPerennialHarvestYearIndex`/`lastPerennialRemovalYearIndex`, `fieldHistory`, lot. |
| Observation | `perennialBlockView` reads stamps/age/load; `perennialBlockAlerts` recomputes overdue each tick from the same stamps. |
| Recovery / buyer / disposal | Care and sale guards read the persisted stamps so recovery is bounded across years. |
| Ledger / NAV | Ledger is append-only per posting; NAV recomputed from persisted structures/inventory. |
| Evidence class | source-verified. |

## Persistence proof

- **Care stamps across New Year.** A grape dormancy window 345–60 wraps. `careSeasonStartYear(day,345,60,year)` returns `year` for days ≥345 and `year−1` for days ≤60 (`perennial-blocks.ts:366-374`). `pruneBlock` stamps `lastPruneSeasonStartYear` (553-555) and refuses a second prune when `lastPruneSeasonStartYear(block,profile) === pruneSeason` (527-535), so a prune on day 355 and one on day 10 are the same season and the guard survives the year boundary. Legacy blocks without the stamp are tolerated via `lastPruneYearIndex`/`lastPruneDay` (376-395). Thin is once per `clock.yearIndex` (585-587); `lastThinYearIndex` is rolled into the next year's alert condition (1702-1717).
- **Yield history.** `recordBlockYield` appends bounded by `MAX_BLOCK_YIELD_HISTORY = 4` (684, 261); advisory and skipped entries are marked and filtered from the biennial mean (1497-1499). `boundedYieldHistory` (906-925) protects the newest real record when backfilling skips. `lastPerennialHarvestYearIndex` lives on the **field**, not the block, so removing and re-establishing cannot harvest twice in one year (977-979, 415-423).
- **Block age/condition/resale.** Age is derived from persisted `establishedYearIndex` (`perennial-blocks.ts:1475`, `perennialBlockView:1552`). Condition/resale persist on the structure record and decay only via `structuresWearNight` (0.5 per month, `finance-system.ts:161`); no reset at day 365/730.
- **Unharvested status.** A bearing year with no lot keeps the block as a NAV asset; the harvest alert fires after day 170 (`perennialBlockAlerts:1761-1782`). The explicit `{year, score:0, skipped:true}` marker is written only by `recordBlockSkippedYear` (854-896) — which has **no live caller** — or by `backfillSkippedYears` at a *later* harvest (1032-1053). Caveat: if no later harvest occurs, the gap is not materialised as a marker; the block still carries `lastPerennialHarvestYearIndex` from prior years and remains consequential.
- **Frost/disease.** `frostInjuryPct` and `diseasePressurePct` are plain persisted numbers; they survive rollover and are cleared only by paid prune (frost) or removal/replant (disease) — no automatic healing.

## Year-boundary checks (day 365 and 730)

- Day 365 ends year 0; grape age = 1, `harvestBlock` → `NOT_BEARING` (980-981). No reset of stamps, history, age or condition.
- Day 730 ends year 1; grape age = 2, still `NOT_BEARING`. Day 731+ (year 2) is the first bearing opportunity. The prompt's 730-day advice is therefore insufficient for grape monetisation; recorded as a source-derived finding, not a runtime claim.
- Across both boundaries, `structuresWearNight` writes condition at most 0.5/month (12 months = 6 points from 100 to 94 for a full year), so structure resale falls but never resets.

## Regressions

- **Positive:** prune on day 355 of year 0, advance to day 10 of year 1, attempt prune → `PRECONDITION_FAILED` (same season); attempt prune on day 350 of year 1 → `OK` (new season) with one new posting.
- **Negative:** carry a frost-injured block across day 365 → `frostInjuryPct` unchanged and factor still dragged at the next harvest; skip harvest in year 2 and advance to year 3 with no subsequent harvest → no `skipped` marker (current gap) but block still in NAV.
