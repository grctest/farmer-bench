# Findings and fixes

Ranked findings for the produce-holding grade-decay lens. Counts: **0 Critical, 0 High, 2 Medium, 1 Low**.

---

## ENV74-M1 - Consolidated observation has no produce holding row or projected grade

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/observe-views-slices.ts#grainStorageView` at lines 94-225; `src/farmbench/engine/observe.ts#StorageObservation` at lines 1289-1346; `src/farmbench/tools/registry/storage.ts#hold_produce` at lines 2504-2599
- **Why:** the observation exposes stored grade, loss and conditions, but the projected grade from `produceHoldingLoss` is only returned by the `hold_produce` action. An agent reading the consolidated observation cannot see holding hours or the grade the lot will carry at the next Night, so it must spend a call to discover forward risk. The prompt's matching-audit note also records this as the remaining Medium caveat.
- **Exact fix:** add a `produce` row to the storage observation carrying lot id, crop id, stored day, holding hours, temperature/RH, clamp condition, `storageLossPct`, `chillingPct`, `projectedLossPct` and `projectedGrade` from the same `produceHoldingLoss` call the Night pass uses, plus the enabling tools (`hold_produce`, `store_root_crop`, `sell_spot`). Keep it bounded like the existing lot rows.
- **Positive regression:** a stored produce lot shows a projected grade before any sale call, and it matches the grade the Night pass writes for the same seed and conditions.
- **Negative regression:** stored grain and flower rows are unchanged, and a non-produce lot gets no produce row.

---

## ENV74-M2 - Produce/root holding decay writes down lot value without a balanced ledger posting

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` at lines 1367-1412 (produce) and 1468-1535 (root); `src/farmbench/engine/agronomy.ts:2137-2144`; contrast `src/farmbench/engine/market-system.ts#postMarketRealizedLoss` at lines 121-149
- **Why:** the Night pass reduces `lot.valueCents` and records `storageLossPct`, but takes no ledger and posts nothing. NAV falls through the inventory sum while the journal's inventory account and P&L stay unchanged. The grain shrink path does post `losses`/`inventory`, so the two storage paths disagree on accounting.
- **Exact fix:** have `advanceStoredCropQuality` return the total write-down cents per lot, and post one balanced `losses` debit / `inventory` credit entry from the agronomy Night caller (once per day, with a memo naming produce/root holding). Keep NAV reading the reduced lot value.
- **Positive regression:** after one Night, the ledger `inventory` account decreases by the same cents as the summed lot-value write-down, and the posting is balanced.
- **Negative regression:** a lot with no holding loss posts nothing, and a retry of the same Night does not double-post.

---

## ENV74-L1 - Holding hours are computed from whole-day ordinals, ignoring the phase

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` at lines 1330-1332 and 1372-1374; `src/farmbench/tools/registry/storage.ts#hold_produce` at lines 2551-2562
- **Why:** both call sites derive hours as `(year/day difference) * 24`. A lot stored in the evening and read the next morning reports 24 hours although only about 12 elapsed, and the Night decay uses the same coarse steps. The catalog holding window is in hours, so phase precision matters near the limit.
- **Exact fix:** compute elapsed hours from absolute ticks (`clock.ticks - storedTick`) or stamp the stored phase/tick alongside `storedYearIndex`/`storedDay`; use the same helper for the action preview and the Night pass.
- **Positive regression:** a lot stored at evening and read at the next morning reports the actual elapsed hours, not 24.
- **Negative regression:** a lot with no phase stamp keeps the legacy day-based estimate rather than throwing.
