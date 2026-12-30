# Gate 5 — Persistent

## Scope

Prove what survives the next tick, phase and crop-year boundary: failed stand, rotation pressure, clamp state, sample lots, plow obligation and receivables. 730-day horizon for this gate.

## Trace tuple

| State object | Written by | Survives day / phase | Survives year 365 → 1 | Reset / expiry risk | Evidence |
|---|---|---|---|---|---|
| `field.cropStand` (failed or mature unharvested) | `applyPlantCompletion`, `agronomy` kill gate | Yes (pure state) | Yes — `advancePhase` changes only the clock; no year-boundary stand clear except perennial stand-life expiry (`crop-completion.ts:1858`) | Cleared only by `terminate_crop`, harvest completion, or a replanted stand | `clock.ts#advancePhase`; `crop-completion.ts` |
| `field.fieldHistory` (yielded sugar-beet row) | `applyHarvestFieldChanges` / `withFieldHistoryOncePerCropYear` | Yes | Yes, last 4 seasons (`history.slice(-4)`) | Bounded retention of 4 rows; no yield-row for an unharvested stand (F-04) | `field-history.ts#withFieldHistory` |
| `field.plowRequiredNext` + `plowRequiredSinceYearIndex/Day` | harvest completion | Yes | Yes | Cleared only by a completed `till` in the current crop year (`createdTick >= yearIndex*TICKS_PER_CROP_YEAR`); not set for an unharvested root stand | `crop-operations.ts:2047-2060`; `registry-work-order-planting.ts:1526` |
| `field.rotation` quality factor | `refreshRotationQualityFactor` via Night | Yes | Recomputed from 4-season history | No hidden reset | `field-history.ts#rotationAcceptance` |
| `lot.storageQuality` (sugar/tare/clamp/loss/stored clock) | `harvestQualityOverlay` at harvest, `store_root_crop`, Night `advanceStoredCropQuality`, `applyRootFrostExposure` | Yes | Yes — `storedYearIndex` makes elapsed cross the boundary; `rootHoldingWindowStatus` uses `(year−storedYear)·365` | Lost if processed by `process_harvest_lot` (F-01); sugar/tare not rewritten downward past the band | `crop-quality.ts#rootHoldingWindowStatus`, `#advanceStoredCropQuality` |
| `lot.grade` / `lot.valueCents` / `lot.quantity` | harvest, clamp decay, frost | Yes | Yes | `qualityKeep` bounded; no year reset | `crop-quality.ts#advanceStoredCropQuality` |
| `market.contracts` row (open coop forward) | `signForwardContract` | Yes | Yes, `deliveryYearIndex` | Auto-settles at delivery day/year; if not settled remains open | `marketing-contracts.ts#settleDueForwardContracts` |
| `ledger` / `finance.receivables` | sale, protect_clamp, contract settlement | Yes | Yes | Double-post guards (`incomePostedStamp`, `STRAW_INCOME_POST_KEY`, `ticketId`, `settledLotIds`) | `ledger.ts#postLedgerEntry` |
| Unharvested sugar-beet carry marker | **none** | n/a | **No** | F-04: `UNHARVESTED_HISTORY_MARKERS` lacks `sugar_beet`; plant writes no row; day-365 writer no-ops | `field-history.ts:713`; `crop-completion.ts:1924` |

## Year-boundary assertions (source-level)

1. `advancePhase` (`clock.ts:112-143`) increments `yearIndex`, sets `day:1`, `phase:'morning'`, `ticks+1`; it does not touch `fields` or `inventory`.
2. `advanceFieldCrop` at `day 365, night` calls `writeCarryOverFieldMarker(field, stand.cropId, yearIndex)` — a no-op for sugar beet because the marker table omits it (F-04).
3. `rootHoldingWindowStatus` (`crop-quality.ts:407`) computes elapsed using `storedYearIndex`/`storedDay`, so a clamp lot continues to age across the boundary.
4. `rootHoldingAlerts` reads the same 20-day window on the new year; a lot in year 2 will fire.
5. `plowRequiredNext` persists into year 2 and the year-1 till cannot clear it because the gate requires `createdTick >= yearIndex*TICKS_PER_CROP_YEAR`.
6. `fieldHistory` retains at most four seasons; a 730-day run retains year-1 and year-2 rows.
7. `market.contracts` rows carry `deliveryYearIndex` and settle in the right year.
8. `assertStateInvariants` runs every tick (`tick.ts#runTick`) and re-checks safe integers, ids and ledger balance.

## Verdict

Pass for stand state, clamp state, plow obligation, rotation history (after harvest), contracts and ledger. Fail for the unharvested sugar-beet legacy: an unharvested field leaves no history row, no unharvested marker, no fitness haircut and no root plow obligation; only the (replantable) failed stand remains. Evidence: `source-verified`; no runtime probe.
