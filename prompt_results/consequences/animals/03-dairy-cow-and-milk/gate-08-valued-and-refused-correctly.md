# Gate 8 - Valued and refused correctly

Prompt `03-dairy-cow-and-milk` | Evidence: **source-verified**; no runtime probe.

## Trace tuple

- **Public tool/action and schema**: `sell_product product=milk qty=...` with optional
  `outlet` (`donation`, `feed_diversion`, `custom_slaughter`, `insurance`, `salvage`,
  `collateral`) and `channel`; `process_livestock`; `cull_livestock`.
- **Registration/availability predicate**: livestock mutations require an existing herd;
  `sell_product` is also exposed for processed/value-added goods without livestock.
- **Handler**: `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`,
  `src/farmbench/tools/registry/animal-care.ts#process_livestock` handler.
- **Engine mutation**: inventory decrement and ledger posting only on success.
- **Scheduler/Night caller**: none for the sale itself; a `processor` pickup is scheduled.
- **Persisted state**: milk lot quality; `finish.cashCents`; `scheduled` pickup rows.
- **Observation/alert**: refusal codes and `enablingTool` in the tool result.
- **Recovery action**: `milk_screen`, treat, cooler, wait out hold/withdrawal.
- **Buyer/disposal gate**: `livestockProductGateBlock` -> `livestockSaleGate` +
  `milkHoldStatus`; `milkOutletBlock` -> `sharedOutletLotBlock`; `milkAndBlock`;
  `lotFoodSafetyBlock`; `livestockLotWithdrawalBlock`; `residueTestAcrossLots`.
- **Ledger/NAV settlement**: `livestockSaleBookValueEntries` (proceeds debit, inventory credit,
  margin to `livestock_sales`, shortfall to `losses`).
- **Exact source symbol**: `milkOutletBlock`, `milkSettlementValueCents`,
  `milkSccDiscountFactor`, `blendMilkSettlementMultiplier`, `aggregateMilkLotQuality`,
  `PRODUCT_PRICE_ARGS`, `MILK_OUTLET_OVERRIDE_KEYS`.
- **Evidence class**: source-verified.

## What the outlets share

- Price keys (`price`, `priceCents`, `pricePerUnit`, `pricePerKg`, ...) are rejected outright
  with `INVALID_SALE` by `PRODUCT_PRICE_ARGS`.
- Quality/attestation keys (`grade`, `scc`, `milkFatPct`, `milkProteinPct`, `tankTempC`,
  `antibioticScreenPositive`, `buyer`, `premium`, ...) are echoed in `ignoredCallerArgs` and
  never settle.
- SCC, fat and protein come from the settled lots (`aggregateMilkLotQuality`, worst SCC,
  quantity-weighted components); the multiplier is blended over the lots actually sold
  (`blendMilkSettlementMultiplier`).
- Tank temperature is the shared head-weighted `bulkTankObservation`, not a caller reading.
- Hold, withdrawal, quarantine, screen, deadstock and certificate gates run before lot removal
  or cash.
- `outlet` can only reduce the certification/welfare premium (`processorOutlet` false); the
  core SCC/temperature/hold refusal is outlet-independent.

## Where valuation/refusal falls short

- The `outlet` label does not change how the load is settled: `milkOutletBlock` computes
  `payableMultiplier` and `disposalCostCents`, but `sellLivestockProduct` reads only
  `allowed`/`ignoredArgs`. A "donation" therefore pays like a sale, and a refused load posts
  no disposal cost (`MILK_OUTLET_DISPOSAL_COST_CENTS = 2500` has no consumer) - finding `DC-06`.
- `milkOutletBlock` is given only the first positive milk lot (`gateLot`), so a lot-level
  `lotHoldUntilTick` on a later lot would be invisible there; no milk lot sets that field
  today, which is exactly the gap finding `DC-01` asks to close.
- No processor standing gate exists for milk: refusal is temperature/SCC/hold/withdrawal/screen
  only.

Result: **PARTIAL** (all outlets share the persisted gate and caller labels cannot upgrade, but
alternate-outlet settlement and disposal are not distinguished).
