# Gate 8 — Valued and refused correctly

**Verdict: Partially functional** (source-verified).

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action and schema | `settle_florist_demand`, `sell_direct` (`florist_direct`, `flower_cull`), `sell_product` (redirect only), `process_harvest_lot`, `donate`, forced sale |
| Registration / availability predicate | `sell_direct` requires a `direct`/`contract` channel carrying the crop; `settle_florist_demand` requires the crop id in `FLOWER_CROP_IDS` |
| Handler | `market-channels.ts` `sell_direct` invoke; `flower-enterprise.ts#settleFloristDemand` |
| Engine mutation | Inventory consumed; `flowerDemand.settlements[]` appended; cash posting |
| Scheduler / Night caller | None at sale; settlement notice next Night |
| Persisted state | `inventory[].grade`, `storageQuality.flowerQuality.grade`, `storageStructureId`, `quantity`, `flowerDemand.settlements[]` |
| Observation / alert | `FLOWER_SETTLEMENT` notice; refusal codes `QUALITY_REFUSED`, `UNACCEPTED_GRADE`, `COOLING_REQUIRED`, `CAPACITY_EXCEEDED` |
| Recovery action | `disposeFlowerLot` at 25 c/bunch |
| Buyer / disposal gate | `markets.json` `florist_direct.accepted_grades = florist_a/b/c`; `flower_cull.accepted_grades = cull`; `settleFloristDemand` refuses `cull` |
| Ledger / NAV settlement | `cash` debit / `crop_sales` credit in both routes; `losses` debit in disposal |
| Exact source symbol | `persistedFlowerSaleGrade` (`flower-quality.ts`), `GRADE_DISCOUNTS` (`grade-discounts.ts`), `settledLotPriceCents` (`market-sale-paths.ts:645`), `flowerLotHoldingFailed` (`infrastructure-assets.ts:612`) |
| Evidence class | `source-verified` + `committed-artifact` |

## Grade truth and refusal

- The sale grade is the **worst** of the stamped `lot.grade` and
  `storageQuality.flowerQuality.grade` (`persistedFlowerSaleGrade`); a caller
  `grade` argument is ignored by both routes (`ignoredArgs` reported).
- `flowerLotHoldingFailed(state, lot)` forces `cull` when the stamped cooler is
  missing, unserviceable or failed, for both routes.
- Grade haircuts: `florist_a 0`, `florist_b 0.08`, `florist_c 0.22`, `cull 0.65`
  (`GRADE_DISCOUNTS`); `cull` is excluded from `florist_direct` and refused by
  `settle_florist_demand`.
- A cull lot can only leave via `flower_cull` (−60 %) or `disposeFlowerLot`.
  `process_harvest_lot`, `donate` and the forced-sale handler all call
  `disposeFlowerLot` for a flower cull lot — no cash is minted.
- `sell_product` redirects flower bunches to `sell_direct`; a bushel-only outlet
  refuses them via `bushelOnlyLotBlock` (`FLOWER_BUNCH_ONLY`), and the
  `sell_direct` handler rejects a flower lot offered under a non-flower crop
  label (`UNIT_MISMATCH`).

## Defects

- **Demand cap bypass (F-03):** `sell_direct channel=florist_direct` does not
  consult `flowerDemandHeadroom`, so the seeded annual cap is optional.
- **Price parity (F-04):** `settle_florist_demand` caps at the
  labour-discounted book value (≈433 c/bunch for a 1-acre `florist_a` lot) while
  `sell_direct` pays the 18 % channel premium without a book cap (≈767 c/bunch),
  so the same lot has two different prices.
- **Partial settlement quirk (F-11):** a partial `settle_florist_demand` rewrites
  the leftover of the taken lot to `cull` even though it is still inside vase
  life.
