# Findings and fixes

Ranked findings for the produce-holding grade-decay lens. Counts: **0 Critical, 0 High, 2 Medium, 2 Low** (after the enhancement pass; originally 0 Critical, 0 High, 2 Medium, 1 Low).

---

## ENV74-M1 - Consolidated observation has no produce holding row or projected grade

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/observe-views-slices.ts#grainStorageView` at lines 94-225; `src/farmbench/engine/observe.ts#StorageObservation` at lines 1289-1346; `src/farmbench/tools/registry/storage.ts#hold_produce` at lines 2504-2599
- **Why:** the observation exposes stored grade, loss and conditions, but the projected grade from `produceHoldingLoss` is only returned by the `hold_produce` action. An agent reading the consolidated observation cannot see holding hours or the grade the lot will carry at the next Night, so it must spend a call to discover forward risk. The prompt's matching-audit note also records this as the remaining Medium caveat.
- **Exact fix:** add a `produce` row to the storage observation carrying lot id, crop id, stored day, holding hours, temperature/RH, clamp condition, `storageLossPct`, `chillingPct`, `projectedLossPct` and `projectedGrade` from the same `produceHoldingLoss` call the Night pass uses, plus the enabling tools (`hold_produce`, `store_root_crop`, `sell_spot`). Keep it bounded like the existing lot rows.
- **Positive regression:** a stored produce lot shows a projected grade before any sale call, and it matches the grade the Night pass writes for the same seed and conditions.
- **Negative regression:** stored grain and flower rows are unchanged, and a non-produce lot gets no produce row.
- **Re-verified:** `grainStorageView` at `observe-views-slices.ts:94-226` still has only structure rows and generic lot rows; `StorageObservation` (`observe.ts:1289-1346`) has no produce-specific field; `get_storage_status` (`observability.ts:329-358`) returns `rootLots` and `flowerLots` but no produce rows. Additionally, a produce lot currently falls into the grain branch: `grainReadout` is computed for `!rootLot && !flowerLot` (`observe-views-slices.ts:167-170`, `:199-211`), so produce lots are shown with grain-only `wetHoldingHours`, `mycotoxinRiskIndex`, `siloHeatingRisk` and a `store_grain`/`manage_storage` enabling tool (source-verified).
- **Improved fix:** add the produce row to both the consolidated `StorageObservation` and `get_storage_status`, and branch on `storageQuality.handlingClass === 'produce'` *before* the grain readout so produce lots are never priced through `grainStorageRiskReadout`. Reuse `produceHoldingLoss` with the same `elapsed * 24` hours the Night pass uses, and include `projectedGrade`, `holdingTempC`/`holdingRhPct`, `storageLossPct`, `chillingPct`, `enablingTools: ['hold_produce', 'sell_spot']`. Regression: a produce lot must not emit `siloHeatingRisk` or `mycotoxinRiskIndex`; grain and flower rows stay byte-identical.

---

## ENV74-M2 - Produce/root holding decay writes down lot value without a balanced ledger posting

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` at lines 1367-1412 (produce) and 1468-1535 (root); `src/farmbench/engine/agronomy.ts:2137-2144`; contrast `src/farmbench/engine/market-system.ts#postMarketRealizedLoss` at lines 121-149
- **Why:** the Night pass reduces `lot.valueCents` and records `storageLossPct`, but takes no ledger and posts nothing. NAV falls through the inventory sum while the journal's inventory account and P&L stay unchanged. The grain shrink path does post `losses`/`inventory`, so the two storage paths disagree on accounting.
- **Exact fix:** have `advanceStoredCropQuality` return the total write-down cents per lot, and post one balanced `losses` debit / `inventory` credit entry from the agronomy Night caller (once per day, with a memo naming produce/root holding). Keep NAV reading the reduced lot value.
- **Positive regression:** after one Night, the ledger `inventory` account decreases by the same cents as the summed lot-value write-down, and the posting is balanced.
- **Negative regression:** a lot with no holding loss posts nothing, and a retry of the same Night does not double-post.
- **Re-verified:** `advanceStoredCropQuality` still takes `(lots, clock, structures)` and no ledger (`crop-quality.ts:1218-1222`); the produce branch writes `valueCents`/`grade`/`storageLossPct`/`chillingPct` at `:1400-1412`; the agronomy Night caller at `agronomy.ts:2137-2144` does not post, while the grain Night shrink in `market-system.ts:630-643` posts balanced `losses`/`inventory` entries through `postMarketRealizedLoss` (`:121-149`). `computeNav` reads `lot.valueCents` (`scoring.ts:565-569`), not the ledger inventory balance, so a balanced posting would not double-count NAV (source-verified).
- **Improved fix:** return the summed write-down cents per category from `advanceStoredCropQuality` and post once from the agronomy Night block with an explicit once-key memo (`produce-holding:<year>:<day>`, like `MARKET_REALIZED_LOSS_MEMO_PREFIX`) so a retry cannot double-post. Two collisions to resolve before applying this: (a) the root frost pass immediately after it (`agronomy.ts:2146-2152`, `applyRootFrostExposure`) also shrinks `quantity`/`valueCents` with no ledger posting - the posting owner must cover both writers or deliberately exclude frost, otherwise the journal stays partial; (b) the root-crop-frost-cellar-loss report raises the same unposted-write-down defect for frost, so both reports must share one posting helper rather than adding two independent postings for the same Night. Regression: produce and root holding losses each post exactly one balanced entry per Night; frost loss posts under its own memo; a second call with the same clock returns unchanged inventory and no second entry.

---

## ENV74-L1 - Holding hours are computed from whole-day ordinals, ignoring the phase

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` at lines 1330-1332 and 1372-1374; `src/farmbench/tools/registry/storage.ts#hold_produce` at lines 2551-2562
- **Why:** both call sites derive hours as `(year/day difference) * 24`. A lot stored in the evening and read the next morning reports 24 hours although only about 12 elapsed, and the Night decay uses the same coarse steps. The catalog holding window is in hours, so phase precision matters near the limit.
- **Exact fix:** compute elapsed hours from absolute ticks (`clock.ticks - storedTick`) or stamp the stored phase/tick alongside `storedYearIndex`/`storedDay`; use the same helper for the action preview and the Night pass.
- **Positive regression:** a lot stored at evening and read at the next morning reports the actual elapsed hours, not 24.
- **Negative regression:** a lot with no phase stamp keeps the legacy day-based estimate rather than throwing.
- **Re-verified:** `advanceStoredCropQuality` derives `elapsed = currentOrdinal - storedOrdinal` from `yearIndex * 365 + day` (`crop-quality.ts:1223`, `:1330-1332`) and passes `holdingHours: elapsed * 24` (`:1374`); `hold_produce` does the same day-difference arithmetic (`storage.ts:2551-2559`). `SimClock` carries ticks, so an absolute-tick elapsed time is available (source-verified).

---

## NEW-01 - Produce lots are rendered through the grain storage risk readout

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/observe-views-slices.ts:160-225` (`grainStorageView` lot rows; `grainReadout` gated only by `!rootLot && !flowerLot` at `:167-170`)
- **Why:** a produce lot held in a non-root weight unit (the normal produce case) is neither a root-weight lot nor a flower lot, so it receives `grainStorageRiskReadout(lot, lot.grainTemperatureC ?? 25)` and is published with `wetHoldingHours`, `mycotoxinRiskIndex`, `sampleGradeSuspected`, `siloHeatingRisk` and a `store_grain`/`manage_storage`/`sell_spot` enabling tool. Those fields are grain-specific, ignore `holdingTempC`/`holdingRhPct`, and can tell an agent a pumpkin lot is at risk of silo heating while hiding its actual produce holding state. (A produce lot whose unit is `cwt`/`t`/`short_ton` falls into the root branch instead and is shown root fields.) It also means the lot is not simply absent from the observation - it is mislabelled.
- **Fix:** branch on `lot.storageQuality?.handlingClass === 'produce'` before computing `grainReadout`; emit produce fields (holding hours from the same day-ordinal helper as the Night pass, temperature/RH, `storageLossPct`, `chillingPct`, projected grade via `produceHoldingLoss`, `enablingTool: 'hold_produce'`) and no grain fields. Keep the root and flower branches untouched.
- **Positive regression:** a stored pumpkin lot shows produce holding fields and no `siloHeatingRisk`/`mycotoxinRiskIndex`; the projected grade equals the Night pass result for the same conditions.
- **Negative regression:** a grain lot still shows the grain readout; a flower lot still shows the flower block; a lot with no `storageQuality` still falls back to today's generic row.

## Enhancement pass summary

| ID | Disposition | Note |
| --- | --- | --- |
| ENV74-M1 | Confirmed | observation gap unchanged; fix extended to `get_storage_status` and the grain-readout mislabel |
| ENV74-M2 | Confirmed | no ledger posting; fix extended with once-key and frost/cross-report collision |
| ENV74-L1 | Confirmed | day-ordinal hours still in both call sites |
| NEW-01 | New | produce lots shown through the grain risk readout (Low) |

Totals: confirmed 3, corrected 0, invalidated 0, new 1. Runtime not re-probed
(seed 42, current ruleset, "standard diversified farm", 365 days).

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| ENV74-M1 | Medium | OPEN | `observe-views-slices.ts:160-225` still has no produce branch (`grainReadout` gated only by `!rootLot && !flowerLot` at `:167-170`); `get_storage_status` root/flower rows only (`observability.ts:262-307`). |
| ENV74-M2 | Medium | OPEN | `advanceStoredCropQuality` still takes no ledger (`crop-quality.ts:1218-1222`); produce branch writes value at `:1400-1412`; Night caller `agronomy.ts:2155-2171` posts nothing. Canonical for root-frost NEW-01. |
| ENV74-L1 | Low | OPEN | Hours from whole-day ordinals at `crop-quality.ts:1223`, `:1330-1332`, `:1374` and `storage.ts:2540-2548`; `SimClock` ticks available. |
| NEW-01 | Low | OPEN | Same `grainReadout` gate `observe-views-slices.ts:167-170`; produce lots emit grain fields. Fix overlaps ENV74-M1. |
<!-- closure-pass:end -->
