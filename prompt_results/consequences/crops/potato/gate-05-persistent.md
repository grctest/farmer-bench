# Gate 5 — Persistent

**Verdict: Partially functional (source-verified).** Stand, storage quality,
plow flag, history and receivables survive tick, phase and year boundaries. An
unharvested potato writes neither a history marker nor a plow obligation (F1).

## Trace tuple

| Element | Value |
|---|---|
| Public tool/action + schema | `plant_field` · `harvest_field` · `store_root_crop` · `sell_spot` · `settle_specialty_contract` |
| Registration/availability predicate | `TOOL_REGISTRY`; `plant_field` checks `FIELD_OCCUPIED` and `PLOW_REQUIRED` |
| Handler | `createPlantingWorkOrder`, `applyHarvestCompletion`, `storeRootCrop`, `sellSpot`, `settleSpecialtyContract` |
| Engine mutation | `createCropStand`, `applyHarvestCompletion` (writes `fieldHistory`, `plowRequiredNext`), `advanceCropStandTick` (keeps stand across day 365), `writeCarryOverFieldMarker` |
| Scheduler/Night caller | `crop-completion.ts#advanceFieldCrop` at `day === 365 && phase === 'night'`; `agronomy.ts` Night; `tick.ts#runTick` |
| Persisted state | `field.cropStand`, `field.fieldHistory`, `field.plowRequiredNext`, `lot.storageQuality` (`storedYearIndex`, `storedDay`), `state.finance.cashCents`, `state.market.receivables` |
| Observation/alert | `crop:plow_obligation`; `rootHoldingAlerts`; `get_field_status` |
| Recovery action | `till` (satisfies plow), `configure_root_store`, `plant_field` |
| Buyer/disposal gate | `settledLotPriceCents`, `potatoOutletGradeDecision` |
| Ledger/NAV settlement | `postLedgerEntry`, `computeNav` |
| Exact source symbol + evidence class | `engine/crop-completion.ts#advanceFieldCrop` (day-365 marker + stand retention), `#PLOW_REQUIRED_AFTER_CROPS`, `engine/field-history.ts#plantingRotationQuality`, `engine/scheduler/carry-over.ts#UNHARVESTED_HISTORY_MARKERS` — **source-verified** |

## Evidence

- The `cropStand` is retained across the day-365/year rollover for annual
  potato (no clearing branch outside perennials/flowers), so a failed stand
  still blocks re-planting (`FIELD_OCCUPIED`) into the next year.
  **source-verified.**
- `applyHarvestCompletion` writes a `fieldHistory` row and, for
  `PLOW_REQUIRED_AFTER_CROPS` (`potato`, `sugar_beet`), sets
  `field.plowRequiredNext = true`; the next `plant_field` refuses with
  `PLOW_REQUIRED` until a `till` work order is completed in the current crop
  year. **source-verified.**
- `UNHARVESTED_HISTORY_MARKERS` (carry-over.ts) holds only `pumpkin` and
  `dry_bean`; `writeCarryOverFieldMarker` is a no-op for potato. `plowRequired`
  is only set from harvest. **source-verified.**
- `lot.storageQuality` (`storedYearIndex`, `storedDay`, `storability`,
  `cellarRotPct`) persists across the year boundary; the Night decay uses
  `currentOrdinal = yearIndex * 365 + day` versus the stored ordinal, so decay
  continues in the new year. **source-verified.**
- Cash/ledger/receivables are written through `postLedgerEntry` and persist in
  `state`. **source-verified.**

## Gaps

- **F1:** no unharvested potato history marker, no plow flag for the unharvested
  case, so the "field stays consequential next year" persistence is incomplete.
- **F5:** cure/storability are persisted but there is no persisted cure
  obligation to enforce.
