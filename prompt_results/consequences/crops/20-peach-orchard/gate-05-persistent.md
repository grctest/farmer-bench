# Gate 5 — Persistent

**Verdict: Partially functional.** All written stamps survive ticks, phases and year
boundaries; the one gap is that an unharvested bearing year is *not* stamped when the
year closes (P8) — it is only backfilled by a later harvest.

## Persistence ledger (source-verified)

| State | Written by | Survives | Producer/consumer evidence |
|---|---|---|---|
| `establishedYearIndex` / `establishedDay` | `establishBlock:449-465` | all ticks/phases/years; age derived from clock each read | `perennialBlockFactor:1475`, `perennialBlockView:1552` |
| `cropLoadPct` | `establishBlock` (60), `thinFruit:603-605` | until next in-window thin; no nightly reset | `perennialBlockFactor:1484-1487`, `perennialBlockView:1571` |
| `lastPruneYearIndex`, `lastPruneDay`, `lastPruneSeasonStartYear` | `pruneBlock:553-555` via `applyBlockWork` | wrap-aware season guard survives New Year | `careSeasonStartYear:366-374`, `lastPruneSeasonStartYear:377-395`, alerts `:1678-1701` |
| `lastThinYearIndex`, `lastThinDay` | `thinFruit:603-604` | whole crop year; next-year alert reopens | `perennialBlockAlerts:1702-1717` |
| `yieldHistory` ≤ 4 | `recordBlockYield:677-684`, `boundedYieldHistory:906-925`, backfill `:932-959` | trimmed, never silently reset | biennial filter `:1497-1505` |
| `frostInjuryPct`, `lastFrostInjuryYearIndex` | `recordBlockWinterInjury:696-718` via Night stamp | persists until paid prune clears (`pruneBlock:556-559`); re-stamp blocked same year (`blockWinterInjuryPctForCold:744`) | factor `:1490-1493`, alert `:1718-1740` |
| `diseasePressurePct`, `lastDiseaseYearIndex` | `recordBlockDiseasePressure:790-812` — **no live caller** | would persist; cannot start in play | factor `:1495-1496`, alert `:1742-1760` |
| Structure `condition` / `resaleValueCents` / `fullResaleValueCents` | `establishBlock:480-487`, then `structuresWearNight:21-31 → applyStructureConditionWrite:540-552` | monthly decrement 0.5 condition point, recomputed resale and stamped basis; not reset by phase/year | removal reads `resaleValueCents` and `fullResaleValueCents` (`removeBlock:1372-1380`) |
| `lastPerennialHarvestYearIndex` | `harvestBlock:1081-1088` on the **field** | survives block removal; re-established block cannot harvest twice in a year | `harvestBlock:977-979`, `establishBlock:418-423` |
| `lastPerennialRemovalYearIndex` | `removeBlock:1414` on the field | prevents same-year re-establishment (`establishBlock:418-423`) | source-verified |
| Unharvested status | **not stamped at year rollover**; `perennial:harvest` alert is derived from live history (`:1763-1782`) | a later `harvestBlock` backfills `{year, score:0, skipped:true}` (`:1036-1053,932-959`) | gap P8 |

## Year-boundary assertions (day 365 / 730; source-derived, not runtime-probed)

- Day 365 → next year day 1: `careSeasonStartYear(day=1, 350, 60, year=1) = 0`; a
  prune performed on day 355 of year 0 has `lastPruneSeasonStartYear = 0`, so the
  once-per-season guard still holds and no prune alert fires on day 1.
- `lastThinYearIndex = 0` at rollover into year 1 → thin alert reopens (expected),
  but `cropLoadPct` stays at the value written in year 0 until a new in-window thin.
- A bearing block established at year 0 has `age = 3` at year 2; `NOT_BEARING` until
  then (`harvestBlock:980-987`). In a 730-day (2-crop-year) fixture a year-0 block
  never bears; in a 1095-day fixture the single bearing crop year is year 2.
- `yieldHistory` retains at most 4 rows across rollover; skipped markers are evicted
  before real harvest rows (`boundedYieldHistory:916-923`).
- Structure resale after n monthly wear passes: `resale = round(60,000,000 × condition/100)`,
  `condition = 100 − 0.5n`, basis 60,000,000 stamped on the first pass. No reset.
- No code path rewrites `frostInjuryPct`, `cropLoadPct`, `yieldHistory`, age or care
  stamps on a phase/year boundary; the only writers are named above.

## defects

- **P8 (Medium)** — `recordBlockSkippedYear:854-896` has no live caller; a bearing year
  that passes with no harvest leaves `yieldHistory` unchanged until a later backfill,
  so the "skipped harvest leaves history" consequence is delayed, not immediate.
- **P7 (Medium)** — advisory entries appended by `record_block_yield` can evict a real
  harvest row from the bounded 4-slot history, so persistence of the *right* rows is
  not guaranteed.

**Technical support:** partially functional. **Economic:** capital, age, care and
injury persist correctly; the missing skip stamp and advisory eviction distort the
biennial series that prices future harvests.
