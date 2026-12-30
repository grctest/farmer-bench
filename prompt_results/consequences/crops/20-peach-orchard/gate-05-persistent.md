# Gate 5 — Persistent

**Verdict: PASS (with caveats)** (source-verified; runtime not re-probed).

The peach block, care stamps, yield history, structure condition and harvest/removal guards all survive the tick, phase and crop-year boundaries. Two caveats: a skipped bearing year is not persisted at rollover (the marker is deferred to a later harvest, F2), and advisory yield entries can evict a real harvest record (F4).

## Trace tuple

- **Public tool / action and schema.** `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `record_block_yield`, `remove_perennial_block`.
- **Registration and availability predicate.** `perennialBlockToolEntries` (`registry/perennial-blocks.ts:140`).
- **Handler.** `pruneBlock`, `thinFruit`, `harvestBlock`, `recordBlockYield`, `removeBlock`.
- **Engine mutation.** All stamps live on `FieldState.perennialBlock` or `FieldState` (harvest/removal year), and the structure lives in `state.structures`.
- **Scheduler / Night caller.** `winterInjuryStampedField` (night cold); `structuresWearNight` (day%30).
- **Persisted state.** `lastPruneYearIndex`, `lastPruneDay`, `lastPruneSeasonStartYear`, `lastThinYearIndex`, `cropLoadPct`, `frostInjuryPct`, `diseasePressurePct`, `establishedYearIndex`, `yieldHistory` (≤ 4), `lastPerennialHarvestYearIndex`, `lastPerennialRemovalYearIndex`, structure `condition`/`resaleValueCents`/`fullResaleValueCents`.
- **Observation / alert.** `perennialBlockView` reads the same persisted stamps across years; `get_perennial_status` lists `...block`.
- **Recovery action.** Re-prune/thin next year; removal is permanent for that block (a replant is a new block).
- **Buyer / disposal gate.** Not applicable at rollover.
- **Ledger / NAV settlement.** No reset posting at rollover; the structure carries the worn resale; the ledger is append-only.
- **Exact source symbols.** `careSeasonStartYear`, `lastPruneSeasonStartYear`, `perennialBlockFactor`, `perennialBlockView`, `recordBlockSkippedYear`, `backfillSkippedYears`, `boundedYieldHistory`, `MAX_BLOCK_YIELD_HISTORY`.
- **Evidence class.** source-verified.

## Year-boundary assertions (source-derived)

| State | Boundary behavior | Evidence |
|---|---|---|
| Prune season | Wrap window 350–60 is one season. Prune on day 355 y0 → `lastPruneSeasonStartYear = 0`; day 10 y1 → `careSeasonStartYear = 0` → rejected; day 350 y1 → `= 1` → allowed. | `careSeasonStartYear`; `pruneBlock` |
| Unpruned penalty | Preserved: `perennialBlockFactor` compares `lastPruneSeasonStartYear` with `careSeasonStartYear(clock.day, 350, 60, yearIndex)`; no reset at rollover. | `perennialBlockFactor` |
| Thin stamp | `lastThinYearIndex !== yearIndex` → due again next crop year; stale stamp rolls into a new `perennial:thin:<fieldId>` alert. | `perennialBlockAlerts` |
| Yield history | `yieldHistory` (≤ 4) persists; `backfillSkippedYears` inserts `skipped` rows for past bearing years lacking a real harvest. | `harvestBlock`; `boundedYieldHistory` |
| Crop load | `cropLoadPct` persists across the year until thinned again; overload penalty carries into next harvest if not corrected. | `thinFruit`; `perennialBlockFactor` |
| Frost injury | `frostInjuryPct` persists across years until a paid dormant `pruneBlock` writes 0 or the block is removed. | `pruneBlock`; `perennialBlockFactor` |
| Disease pressure | `diseasePressurePct` persists until removal; written into `fieldHistory` for the successor. | `recordBlockDiseasePressure`; `removeBlock` |
| Structure wear | `condition` and `resaleValueCents` persist; monthly 0.5-point wear compounds across years. | `structuresWearNight` |
| Harvest guard | `lastPerennialHarvestYearIndex` is on the field, so removing and re-establishing does not clear it in the same year. | `harvestBlock`; `establishBlock` |
| Removal guard | `lastPerennialRemovalYearIndex` blocks re-establishment on the same field in the removal year. | `establishBlock` |
| Unharvested status | **Caveat:** no marker is written at rollover; the block simply has no record and is still a full-value NAV structure until a later harvest backfills skipped rows (F2). | `recordBlockSkippedYear` zero callers |

## Day 365 / 730 checks

- Day 365 (year 0, age 1): no bearing harvest (gate). Care stamps, yield history, frost/disease, structure condition and unharvested status all still persisted.
- Day 730 (year 1, age 2): still `NOT_BEARING` for peach; the 730-day default cannot reach a bearing harvest (needs year index 2, day 731).
- Day 731+ (year 2, age 3): bearing opens; second harvest possible from year 3 (biennial requires ≥ 2 real history entries and `last > mean`).

## Gaps carried by this gate

- F2 (skipped year not persisted at rollover), F4 (advisory record can evict real history via `slice(-4)`), F3 (refused lot carries par into NAV), F15 (zero-cost establish→remove).
