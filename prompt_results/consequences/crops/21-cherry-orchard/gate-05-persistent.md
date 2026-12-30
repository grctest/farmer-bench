# Gate 5 — Persistent

Verdict: **PASS with one gap (source-verified; runtime not re-probed)**. Care stamps, `yieldHistory` (≤4), block age, structure condition/resale and field-level harvest/removal guards survive ticks, phases, crop-year boundaries and replays. The skipped-year marker is not persisted when a bearing year is skipped (it is only back-filled by a later harvest) — finding F1.

## Trace tuple

| Element | Source-verified value |
|---|---|
| Public tool/action + schema | Care/harvest/sell/remove tools; `get_perennial_status`/`get_perennial_profiles` read; `record_block_yield` (advisory). |
| Registration/availability | All admitted; phase M/A/E (reads `*`); no availability predicate. |
| Handler | Same state transition functions as Gate 1. |
| Engine mutation | Persisted fields on `FieldState.perennialBlock` and `structures[]`; no reset path on rollover. |
| Scheduler/Night caller | `structuresWearNight` (`day % 30`), `winterInjuryStampedField` (Night), `buildObservationTail` (alerts). |
| Persisted state | `lastPruneYearIndex/Day/SeasonStartYear`, `lastThinYearIndex/Day`, `cropLoadPct`, `yieldHistory`, `frostInjuryPct`, `diseasePressurePct`, `established*`, field `lastPerennialHarvestYearIndex`/`lastPerennialRemovalYearIndex`, structure condition/resale. |
| Observation/alert | Alerts and block view recompute from these persisted fields; no in-memory-only status. |
| Recovery action | Prune clears frost; thin resets load; harvest/sell/remove consume state; none resets history except new harvest entries. |
| Buyer/disposal gate | Sale/disposal consume lots by id; harvest/removal year guards persist on the field. |
| Ledger/NAV settlement | Structure write-down persists with condition; ledger append immutable; `computeNav` re-reads persisted fields. |
| Exact source symbols | `careSeasonStartYear`, `lastPruneSeasonStartYear`, `recordBlockYield`, `boundedYieldHistory`, `backfillSkippedYears`, `applyStructureConditionWrite`, `structuresWearNight`. |
| Evidence class | source-verified. |

## Persisted state and lifetime

| State | Persists across | Evidence (source-verified) |
|---|---|---|
| `establishedYearIndex`, `establishedDay` | All ticks/years; age = `yearIndex - establishedYearIndex + 1` | `perennial-blocks.ts:447-454,1468` |
| `lastPruneYearIndex`, `lastPruneDay`, `lastPruneSeasonStartYear` | Year boundary; wrap-around season identity is stable (`careSeasonStartYear`: day ≥ 355 → year*; day ≤ 65 → year*−1). A prune on day 355 still counts on day 10 of the next year. | `perennial-blocks.ts:354-394,511-563` |
| `lastThinYearIndex`, `lastThinDay`, `cropLoadPct` | Year boundary; `cropLoadPct` is never auto-reset to 68. An overload set in year N persists into year N+1 until a paid thin in the next window. | `perennial-blocks.ts:565-609,1481-1486` |
| `yieldHistory` (max 4) | `recordBlockYield` appends and slices to the last 4; `boundedYieldHistory` inserts in year order and drops skipped markers first. Advisory/skipped entries never enter the mean or slot. | `perennial-blocks.ts:260,647-693,905-959` |
| `frostInjuryPct` / `lastFrostInjuryYearIndex` | Persists across ticks and years until a paid `pruneBlock` sets it to 0 and stamps the current year; after a prune in a year, the cold gate will not re-stamp that year. | `perennial-blocks.ts:732-777,556-558` |
| `diseasePressurePct` / `lastDiseaseYearIndex` | Persists; read by factor/alert/removal. Only written at establishment from successor pressure (no live in-season writer, F3). | `perennial-blocks.ts:789-846` |
| Structure `condition` / `resaleValueCents` / `fullResaleValueCents` | Monthly wear every 30th day (`-0.5` condition); `applyStructureConditionWrite` computes resale from the stamped full basis; a year's 12 ticks = −6 condition. | `finance/structure-wear-night.ts:15-30`; `machinery.ts:527-540` |
| Field `lastPerennialHarvestYearIndex` | Survives block removal: a same-year re-establish cannot harvest twice; `establishBlock` refuses when set to `clock.yearIndex`. | `perennial-blocks.ts:419-424,948-955,1100-1110` |
| Field `lastPerennialRemovalYearIndex` | Survives removal: same-year re-establish refused (`PRECONDITION_FAILED`). | `perennial-blocks.ts:419-424,1414-1418` |
| `fieldHistory` (≤4) | Appends the removal row with disease pressure; survives rollover for successor pricing. | `perennial-blocks.ts:1395-1411` |
| Harvest/removal once-only | `lastPerennialHarvestYearIndex`, `ALREADY_HARVESTED`, duplicate lot id check; `establishBlock`/`harvestBlock` cross-check. | `perennial-blocks.ts:978-1005` |

## Year-boundary assertions (365 → 730 days)

- **Care stamps**: not reset at day 365. On day 1 of the next year the `careSeasonStartYear` returns the prior year for the wrap-around window; `pruneDue` remains false if the block was pruned in the prior dormancy and true otherwise. No code path resets `lastPrune*`/`lastThin*` at rollover.
- **Age**: strictly grows with `clock.yearIndex`; a cherry block established year 0 is age 1 in year 0 (365-day run), age 2 in year 1 (730-day run), and reaches age 5 (first harvestable) only in yearIndex 4 (`establishedYearIndex + bearingAgeYears - 1`). So no 365/730-day run can harvest cherry.
- **History**: retained across rollover; `backfillSkippedYears` marks only past bearing years when a later harvest occurs. A skipped year itself has no marker until that backfill (F1).
- **Structure**: `structuresWearNight` runs on `day % 30 === 0` across the year boundary (day 360, then day 30 of the next year), so wear is continuous; no reset at year end.
- **Unharvested status**: there is no persisted per-year "unharvested" flag in `PerennialBlockState`; after a bearing year with no harvest, the only state is the absence of a history entry and the ongoing `perennial:harvest:<fieldId>` alert while the year's thin window is closed. On rollover the old gap is silent until a later harvest back-fills it (F1). The block itself remains a live NAV asset with the same structure resale.
- **Replay/snapshot**: all mutations are immutable field copies + ledger append; replaying the same call id is idempotent at the dispatcher, and a new call id after a state mutation hits the stored guards (harvest year, thin year, prune season, block exists, structure gone, lot gone).

## Night wear and persistent condition semantics

- `structuresWearNight` writes `condition = max(0, round((condition − 0.5) × 10)/10)` on every 30th day for every structure, then stamps `fullResaleValueCents` via `applyStructureConditionWrite`. The first wear on a freshly established block stamps `fullResaleValueCents = 2,000,000×acres` and sets `resaleValueCents = basis × 99.5%`; `computeNav` then prices at full basis minus the condition write-down, so no value is double-counted (`scoring.ts:458-484,543-545`).

## Gate verdict

**Pass with gap.** All implemented block/structure/lot state persists honestly through rollover and replay. The skipped-year marker is not persisted at the moment the year is skipped (F1), so the "skipped year leaves history" guarantee is partial.
