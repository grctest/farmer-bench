# Findings and fixes

Re-derived from the current tree on 2026-12-29 for the storage → drying → sale-grade seam. All findings are **source-verified**; runtime behaviour was not re-probed.

Severity: **Critical** / **High** / **Medium** / **Low**.

---

## F1 — High, OPEN — `settle_specialty_contract` bypasses the single grade gate and the food-safety hold

**Where:** `src/farmbench/tools/registry/markets-specialty.ts` (`settle_specialty_contract` handler), lines ~986 and ~1381.

**Evidence:**
- The handler builds its grade from the raw persisted `lot.grade` (`markets-specialty.ts:1381-1384`) instead of `effectiveGradeForLot(lot)`. The shared gate (`src/farmbench/engine/drying.ts:1474`) caps a lot to `sample` for heating/mycotoxin risk (`ownMycotoxinRiskIndexForCoStorage` → `mycotoxinRiskIndex` over `moisturePct`, `lotBinTemperatureC`, `wetHoldingHours`) and for chilling. `settledLotPriceCents` re-derives DON, germination, bruise, severe moisture and `overheated`, but **not** wet-holding/heat/chilling/co-stored risk.
- The handler calls `lotSettlementGuard({ ..., foodSafety: false, ... })` (`markets-specialty.ts:986`), which skips `lotFoodSafetyBlock` (`src/farmbench/engine/livestock-sale-gate.ts:175`), i.e. `LOT_QUARANTINED` and `FEED_SAFETY_HOLD`.

**Consequence:** A corn lot held wet and warm (persisted grade `US No. 1`, high `wetHoldingHours`/`grainTemperatureC`, low DON) resolves to `sample` at `sell_spot`, `settle_elevator` and `sell_direct`, but settles at the `US No. 1` price through `settle_specialty_contract`. A quarantined lot can also leave through this outlet. That breaks "a heating lot is gated at every outlet" and contradicts `lat.md/crop-operations.md` ("Every outlet prices that same lot through `effectiveGradeForLot`").

**Exact fix:**
1. In the `settle_specialty_contract` handler, for non-flower lots replace `gradeInput = lot.grade` with the shared gate, reusing the spot path's cap:
   `effectiveGradeForLot(lot)` then `settlementGradeCapForLot(lot, mycotoxinRiskIndex(lot.moisturePct ?? 14, lotBinTemperatureC(lot), lot.wetHoldingHours ?? 0, mycotoxinRiskContextForLot(lot)), SAMPLE_GRADE_MYCOTOXIN_THRESHOLD)` (mirror `markets-tool-sell-spot.ts:593-610`). Keep `persistedFlowerSaleGrade` for flower lots.
2. Change `foodSafety: false` to `foodSafety: true` (or delete the override) so `LOT_QUARANTINED`/`FEED_SAFETY_HOLD` reach this outlet.

**Regression scenarios:**
- *Positive (gate holds):* seed state with a corn lot `grade:"US No. 1"`, `moisturePct:20`, `wetHoldingHours:36`, `grainTemperatureC:35`, `donRiskPct:0.4` → call `settle_specialty_contract`; expect the lot priced at the `sample` quote (or refused), matching `sell_spot`'s effective grade for the same lot. Also a lot with `quarantineReason` set → expect `LOT_QUARANTINED`.
- *Negative (no false block):* a dry, cool, sound corn lot (`moisturePct:14`, `wetHoldingHours:0`, `grade:"US No. 1"`) still settles at the persisted grade at the specialty outlet.

---

## F2 — Medium, OPEN — prepaid drying credit is outlet-local and not consumed

**Where:** `src/farmbench/tools/registry/logistics.ts:1781-1804` (`settle_elevator`), `src/farmbench/tools/registry/markets-tool-sell-spot.ts:548-569` (`sell_spot`, elevator path), `src/farmbench/tools/registry/community.ts:744,1109` (co-op delivery), `src/farmbench/engine/storage-logistics.ts:1036` (`consumeInventoryQuantity`).

**Evidence:**
- `dryGrainLot` stamps `dryingFeePaidCents` on the lot (`drying.ts:899,953`). Only `settle_elevator` and the `sell_spot` elevator branch read it and pass it to `wetLotSettlementAdjustment`, which caps the credit at the gross fee (`market-sale-paths.ts:554-567`).
- Co-op delivery computes `elevatorDryingFeeCents(...)` directly (`community.ts:744,1109`) without passing `dryingFeePaidCents`, so a lot that already paid a `dry_batch` fee pays the full elevator drying fee again.
- `consumeInventoryQuantity` (`storage-logistics.ts:1053-1079`) reduces `quantity`/`valueCents` but leaves `dryingFeePaidCents` intact. A partial sale that claims the credit leaves the full stamp on the remaining lot, so a second partial sale can claim the same prepayment again (bounded by that sale's gross fee).

**Consequence:** mixing/wet-lot drying economics are not settled once at every outlet; prepaid drying can be double-charged (co-op) or double-credited (partial sales).

**Exact fix:**
1. Add a small helper, e.g. `consumeDryingCredit(lot, creditedCents)` in `storage-logistics.ts`, and apply it inside `sellSpotLot`/`consumeInventoryQuantity` when `dryingFeeAlreadyPaidCents > 0`, so the stamp decreases and is never re-claimed.
2. Route co-op delivery through `wetLotSettlementAdjustment` (or pass `lot.dryingFeePaidCents` into its `dryingFeeCents`) so every outlet that charges a drying fee applies the same capped credit.

**Regression scenarios:**
- *Positive (dried once):* dry a wet lot via `manage_storage dry_batch` (cash fee posted, `dryingFeePaidCents > 0`), then deliver the same lot to co-op / elevator; expect the total drying charge across dry + settle never to exceed one catalog charge. Then sell 50% and 50% at elevator; expect the credit to be applied at most once in total (second sale's `dryingFeeAlreadyPaidCents` is 0).
- *Negative (undried wet lot):* a wet lot with `dryingFeePaidCents` absent still incurs the full `grossFeeCents` at the elevator.

---

## F3 — Low, OPEN — stage-2 wording assumes Night rewrites grain temperature

**Where:** `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (1319); `src/farmbench/engine/bin-entry.ts:219-227`; `lat.md/crop-operations.md` (storage quality section).

**Evidence:** `advanceStoredCropQuality` rewrites grade, quantity, value and the storage-loss/moisture record; it does not write `grainTemperatureC`. Grain temperature is stamped once at `enter_bin` from the resolved aeration air (`bin-entry.ts:219-227`) and read by `lotBinTemperatureC`/`mycotoxinRiskIndex`; a missing reading is disclosed as a labelled provisional warm-grain assumption in `get_storage_status` (`observability.ts:281-292`). The seam prompt's stage-2 description ("changes grade and temperature") is therefore not matched by the Night writer.

**Exact fix (minimal, no state-hash change):** correct the seam expectation in `lat.md/crop-operations.md` to say grain temperature is a bin-entry/aeration fact, not a Night-advanced value. If a live Night temperature drift is actually wanted, add a bounded state-derived drift in `advanceStoredCropQuality` from `storageAirForDay` plus the lot's structure state, and update the invariant bounds.

**Regression scenarios:**
- *Positive:* after a Night pass on a warm/recently-entered wet lot, `get_storage_status` continues to report the recorded `grainTemperatureC` and `grainTemperatureSource:'lot_reading'`; no silent drift.
- *Negative:* a bin-entered lot whose aeration air was cold reports the cold reading, not the day's ambient air (no regression to a temperature that disagrees with the aeration stamp).

---

## Resolved in current source (not re-reported)

- `recordWarehouseReceipt` / `warehouseReceiptKey` stamp a single gate-bound warehouse receipt.
- `binMixingDecision` derives spread from persisted lots (stage 1), `dryGrainLot` charges once (stage 3), and `advanceStoredCropQuality` regrades at Night (stage 2).
- `publishedTestWeightBandForCrop` is the catalog-derived test-weight authority used by `harvestGradeForCrop`.
- `postharvestProduceGrade` is the single produce-grade authority.

## Notes

- Prior report contents were replaced with this re-derivation.
- No runtime probe was run; no source, test, catalog, config or `lat.md` file was modified.
