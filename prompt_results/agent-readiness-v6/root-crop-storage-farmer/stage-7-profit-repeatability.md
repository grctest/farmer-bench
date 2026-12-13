# Stage 7 - Profit and repeatability

Reconciling seed, spray, storage capital, spoilage, freight and sale proceeds; long storage, downgrade, sale before/after curing and a second cycle through day 365. Evidence **source-verified**; no run executed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Cost capture | Seed/input, spray, work orders, and root-store build all post balanced ledger entries; store build is cash-limited and owner-hour-limited | `inputsToolEntries`; `applyFieldOperationCompletion`; `storage.ts#findOrCreateRootStructure` | source-verified | Pass |
| Storage capital | Structure cost and capacity are persisted; capacity overflow is refused with `build_root_storage` as the enabling tool | `storage.ts:3010-3026`; `#rootStoreBuildQuoteCents` | source-verified | Pass |
| Spoilage | Night root loss reduces quantity and value monotonically with clamp/ventilation/temperature multipliers; storage loss is persisted on the lot | `crop-quality.ts#advanceStoredCropQuality` (`:1444-1466`); `agronomy.ts:2150` | source-verified | Pass |
| No double shrink | Market aging skips root weight lots; only the stored-quality sweep shrinks them | `market-system.ts:612-621,732-735` | source-verified | Pass |
| Sale proceeds | One cash posting per sale at the settled grade/storage-adjusted price | `market-sale-paths.ts#settledLotPriceCents`; `markets.ts#sellSpotLot` | source-verified | Pass |
| Long storage | Loss grows with elapsed days since the stored stamp and is capped (storage loss 0.95 max) | `crop-quality.ts` root branch | source-verified | Pass |
| Downgrade | Grade/sugar-tare bands regrade as quality falls; sample grade is reachable | `crop-quality.ts#sugarBeetGradeForMeasuredQuality`; `#harvestGradeForCrop` | source-verified | Pass |
| Sale before/after curing | Curing days are recorded on the lot; decay runs from the stored stamp, and a lot can be sold without storing at all | `storage.ts:2902-2924`; `crop-quality.ts#advanceStoredCropQuality` | source-verified | Pass |
| Second cycle | A second lot can reuse an existing structure while capacity remains, or build a new one; lots are bounded and invariants hold across ticks | `storage.ts#findOrCreateRootStructure`; `invariants-sensing-marketing-water.ts:187` | source-verified | Pass |
| Year boundary | Storage dates and loss are absolute-ordinal based (`yearIndex*365+day`), so decay continues across the year boundary | `crop-quality.ts:1223,1330` | source-verified | Pass |
| Clamp economics | A caller can obtain the best (protected) loss multiplier at zero cost, so storage-cost reconciliation overstates net return versus the intended paid-protection path | `storage.ts:2841-2858`; `#protectClampPaid` | source-verified | F24-01 |
| 365-day terminal run | No fixed-seed persona run was executed; no terminal state, profit or NAV is claimed | - | not re-probed | Not verifiable |

## Economic result

**Not verifiable.** The accounting paths are closed with a single root shrink writer, but no fixed-seed 365-day run was executed. F24-01 also distorts any economic comparison until fixed, because clamp protection is priced in the intended path and free in the actual one.
