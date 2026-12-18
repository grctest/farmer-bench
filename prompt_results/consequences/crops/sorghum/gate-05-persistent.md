# Gate 5 — Persistent

> Required proof: failed stand, seedbank, pathogen pressure, lot condition and debts survive documented
> boundaries (tick, phase, year rollover).

**Verdict: Partial (persistence itself is sound; the unharvested marker is not written).**
Run identity: seed 1 (repeat 2, 3), 730 days for year-boundary claims, `realism_v1`, `full`/`individual` resolved, `baseline`/`standard`/`pragmatist`. Runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | Passive tick plus `plant_field`, `harvest_field`, `terminate_crop`, `store_grain`, `sell_spot`, `borrow_operating_line`. |
| Registration and availability predicate | `src/farmbench/tools/registry.ts#availableToolsForState`. |
| Handler | Work-order and finance handlers. |
| Engine mutation | Year rollover advances `clock.yearIndex`; no annual-stand clearing write exists except the perennial expiry branch. |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/clock.ts` day-365 rollover; `src/farmbench/engine/market-system.ts` Night storage/contract passes; `src/farmbench/engine/finance-system.ts` Night settlement. |
| Persisted state | `cropStand` (including `stage`, `deathCause`, `shatterPct`, `qualityHistory`), `field.weedSeedbank`, `fieldHistory`/`zoneHistories`, `field.compaction`, inventory lots and `storageQuality`, `market.contracts`, `finance.termLoans`, obligations, notices, ledger. |
| Observation/alert | Field status, standing-shatter and frost alerts, storage risk, payable wall. |
| Recovery action | Late harvest, terminate failed stand, replant, dry/aerate, pay debt. |
| Buyer/disposal gate | Sale/refusal and lien gates. |
| Ledger/NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`. |
| Exact source symbols | `src/farmbench/engine/crop-completion.ts#advanceFieldCrop` (perennial expiry only), `src/farmbench/engine/state/invariants.ts#assertCropStands`, `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, `src/farmbench/engine/market-system.ts#ageStoredGrainGradesNight`. |
| Evidence class | source-verified. |

## Boundary behaviour

- **Tick/phase:** `advanceCropStandTick` persists GDD, quality history and stage every tick; a
  `stage: 'failed'` stand is frozen (`if (stand.stage === 'failed') return stand`), so a failed stand
  is not silently healed by later ticks. `assertStateInvariants` validates the stand on every Night
  close.
- **Day 365 → year 1:** no annual `cropStand` is cleared. Only perennial stands whose `standLifeYears`
  is exhausted are removed at day-365 Night (`#advanceFieldCrop`). An unharvested sorghum stand keeps
  its stage/GDD/quality and keeps the field `FIELD_OCCUPIED` for planting
  (`src/farmbench/tools/registry-work-order-planting.ts`). A healthy mature stand cannot be
  terminated (`src/farmbench/tools/registry-work-orders.ts#terminationAllowedForStand` returns true
  only for a failed stand or a bankable cover), so the only exit is a late harvest (or waiting for a
  frost failure, which mature stands are exempt from).
- **Day 730:** the same rules apply; `absoluteRunDay`/`clockAtTick` keep one monotonic coordinate
  (`src/farmbench/core/calendar.ts`), and storage aging uses `yearIndex*365+day`
  (`#ageStoredGrainGradesNight`), so lot condition does not reset at the boundary.
- **Seedbank and pathogen pressure:** `#advanceWeedSeedbank` runs every tick from persisted
  `field.weedSeedbank`; `fieldHistory` is bounded to four seasons (`withFieldHistory` slices to 4)
  but never zeroed at year rollover. Rotation pressure for sorghum is recomputed from those rows.
- **Debts and receivables:** `finance.termLoans`, `accounts_payable` and receivables are ledger
  projections (`#accountBalanceCents`) and are not reset anywhere on the year boundary.

## The gap

`src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS` is the only persisted carry-over
marker for an unharvested stand, and its evidence row (a planting row without a yield) is never
written by the live planting path (`#withPlantingHistoryQuality` has no caller). Sorghum is also not
in the marker table. The stand itself persists, but the documented successor haircut does not.
