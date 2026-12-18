# Gate 05 — Persistent

**Verdict: Partial.** Care stamps, bounded yield history, block age, structure condition/resale and
unharvested status all survive their documented ticks/phases/years. The "unharvested status" is a
one-directional gap: a bearing year with no harvest is only backfilled as a `skipped` row at a
*later* harvest, because `recordBlockSkippedYear` has no live year-boundary caller (F6).

## Required trace tuple

| Field | Value |
|---|---|
| Public tool / action / schema | all nine perennial tools; `end_day`/`end_phase` advance the clock through the dispatcher. |
| Registration / availability predicate | perennial group `M/A/E`; clock tools per `lat.md/tool-plumbing.md`. |
| Handler | care/harvest handlers persist patches on `field.perennialBlock`; no handler performs cleanup at rollover. |
| Engine mutation | `applyBlockWork`, `harvestBlock` → `recordBlockYield`, `backfillSkippedYears`, `boundedYieldHistory`; `structuresWearNight`; `winterInjuryStampedField`. |
| Scheduler / Night caller | `finance-system.ts:161` and `agronomy.ts:1370`; no Night caller for skip-year/disease. |
| Persisted state | `PerennialBlockState` stamps; `FieldState.lastPerennialHarvestYearIndex`/`lastPerennialRemovalYearIndex`; `StructureState.condition`/`resaleValueCents`/`fullResaleValueCents`; `inventory` lot. |
| Observation / alert | alerts recompute from persisted stamps each observation; `perennialBlockView.yearsToBearing`, `nextHarvestYearIndex`. |
| Recovery action | paid prune clears frost stamp; thin resets load for its year; later harvest backfills skips. |
| Buyer / disposal gate | n/a for persistence. |
| Ledger / NAV settlement | ledger posts persist across snapshots; no reset logic touches them. |
| Exact source symbol | `careSeasonStartYear`, `lastPruneSeasonStartYear`, `lastThinYearIndex`, `MAX_BLOCK_YIELD_HISTORY`, `boundedYieldHistory`, `backfillSkippedYears`, `applyStructureConditionWrite`, `recordBlockSkippedYear` (no caller). |
| Evidence class | source-verified. |

## Tick / phase / year-boundary proof

| State | Survives | Mechanism | Reset? |
|---|---|---|---|
| `lastPruneYearIndex`, `lastPruneDay`, `lastPruneSeasonStartYear` | next tick, phase, year | persisted on block; `lastPruneSeasonStartYear(block,profile)` maps day 355 and next-year day 10 to one dormancy season | None; a second prune in the same season is `PRECONDITION_FAILED` |
| `lastThinYearIndex`, `cropLoadPct` | next phase and year | `thinFruit` rejects same `clock.yearIndex`; `cropLoadPct` stays at the last set value into next year | None |
| `yieldHistory` (≤4) | year rollover | `.slice(-MAX_BLOCK_YIELD_HISTORY)`; `boundedYieldHistory` drops skipped rows first, then oldest | Advisory rows can evict a real row (F11) |
| Block age | year rollover | `clock.yearIndex − block.establishedYearIndex + 1` derived from persisted establish stamp | None |
| `frostInjuryPct`, `lastFrostInjuryYearIndex` | season/year | written by Night, read by factor; cleared only by paid prune | Prune sets 0; a new-year cold can re-stamp (F3) |
| `diseasePressurePct` | year, removal, replant | `removeBlock` copies it into `fieldHistory`; successor establishment reads it | Only replant succession consumes it; no live writer (F7) |
| `StructureState.condition`, `resaleValueCents` | day 365/730 | `structuresWearNight` writes via `applyStructureConditionWrite`, stamping `fullResaleValueCents` | No reset; monotone wear |
| Unharvested status | next year | `perennial:harvest:<fieldId>` alert fires after day 160; `perennialBlockView.nextHarvestYearIndex` advances | No carry cost; skip row only at a later harvest (F6) |
| `lastPerennialHarvestYearIndex`, `lastPerennialRemovalYearIndex` | block removal/re-establishment | stored on `FieldState` so a new block cannot harvest or re-establish in the same year | None |

## Year-boundary assertions (no runtime probe)

- At day 365 → day 1 next year, `careSeasonStartYear` keeps a day-355 prune and a day-10 prune in
  the same season; a day-10 prune is rejected if season stamp matches.
- At day 730, age = 2 for a block established year 0; `NOT_BEARING` still holds (`age < 4`).
- A `sample` lot minted on a bearing year remains in `inventory` until sale or paid disposal; no
  Night pass discounts it (Gate 04, cold-chain gap).
- `perennialPaybackAlerts` recomputes from the constant `PERENNIAL_RUN_HORIZON_YEARS = 1` regardless
  of the configured attempt horizon (F5); this is a readout, not a state reset.

Positive regression (P1/N6): a block established year 0, pruned day 355, thin day 120 is harvested
in year 3 (age 4) with all three stamps still present and `yieldHistory` ≤4.
Negative regression (N6): the same block's stamps are not cleared by `end_day`/`end_phase` or by
`computeNav`; a second thin in year 3 is rejected and no code path rewrites `establishedYearIndex`.
