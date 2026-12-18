# Stage 6 - Product sale

**Persona objective:** turn a milk lot into cash at an engine-derived price, with no caller-supplied price able to move the number.

**Docs read:** `lat.md/livestock.md` (Dairy and processing), `lat.md/marketing-channels.md` (Direct channels, Chains and sale paths), `lat.md/tool-catalog.md` (Markets and logistics), `lat.md/tools.md` (Tool contracts and perception).

## Documented intent

`sell_product` settles livestock products and `processed_*` finished goods at catalog-derived prices; accepted aliases are normalised and caller price keys are ignored (`lat.md/tool-catalog.md`). `settledLotPriceCents` makes the engine quote authoritative, and caller prices cannot override it (`lat.md/enterprise-economics.md`).

## Traced chain

```
sell_product (markets.ts, order 52, phase M/A/E)
  -> finishedGoodPriceCentsPerKg(product) ? sellFinishedGoodLot : ...
  -> crop redirect if product is a crop or a harvest lot
  -> apiarySaleBlocked / lienSaleGuard / gradedLotSaleGate / contractReviewBlock
  -> residueTestAcrossLots -> withPersistedResidueResults
  -> sellLivestockProduct(registry-livestock-sales.ts)
       product catalog lookup (category livestock)
       PRODUCT_PRICE_ARGS rejection
       lotFoodSafetyBlock
       quantity integer > 0 and <= available
       settledLotPriceCents(catalog base)
       welfare / certification / honey / egg stages
       milk outlet gate + milkAndBlock + component multiplier + dump + spoilage
       inventory removal + livestockSaleBookValueEntries -> ledger
       recordSaleReputation('processor', revenue)
  -> spotSaleFrictionCents (fee + slippage) -> marketing/cash ledger
```

## What works

- **Caller prices are rejected.** Any key in `PRODUCT_PRICE_ARGS` (`price`, `priceCents`, `pricePerUnit`, `pricePerKg`, `pricePerHead`, ...) returns `INVALID_SALE` with `reason: 'product price is catalog-controlled'` before any state change (`registry-livestock-sales.ts#sellLivestockProduct`). The provider schema also filters these keys through `REJECTED_PRICE_ARG_KEYS` in `input-schema-fallbacks.ts`.
- Quality attestations (`tankTempC`, `scc`, `milkFatPct`, `grade`, `premium`, `netPriceMultiplier`, ...) are echoed as ignored (`ignoredCallerArgs`).
- The quote is engine-derived: catalog `base_price` -> `settledLotPriceCents`, then the persisted milk multiplier, then the dump share.
- Residue testing, liens, holds and graded-lot gates run before cash.
- The sale posts a balanced ledger entry to cash or receivables and moves processor standing.

## What is broken

1. **The sale tool disappears when the last herd leaves.** `sell_product` is in `LIVESTOCK_ONLY_TOOLS` and, without a livestock domain, is admitted only when `hasValueAddedInventory` (processed lots, lines or batches). A raw milk lot is not value-added. Fixed-seed probe P1 (`seed 1`): opening farm `sell_product: true`; no herds + raw milk lot `false`; no herds + `processed_*` lot `true`. Stored milk is stranded. See F-03.
2. **Continuous pounds are sold as integers.** `quantity` must be a safe integer. Milk lots are minted with fractional pounds (`stockUnits` from `productUnits`), so sub-pound remainders can never be sold and keep counting against tank occupancy. `sellSpotLot` explicitly allows fractional quantities for pounds/kilograms/litres, so the two sale paths disagree. See F-16.
3. **The published payable ceiling is not enforced.** `milkOutletBlock` caps the processor at 1.25, but settlement uses `milkPricing.netMultiplier`, which can reach 1.277 (P3: 1,000 lb at 42c paid 53,634 cents vs a 52,500-cent cap). See F-11.
4. **Alternate milk outlets still pay cash.** `outlet: 'donation'` (and insurance, collateral, salvage, feed diversion, custom slaughter) goes through the same proceeds posting; the outlet only caps the multiplier at 1.0 and withholds certification. A donation books cash. See F-21.
5. **Sale friction is booked outside the milk result.** `markets.ts` debits `marketing`/credits `cash` for `spotSaleFrictionCents` after `sellLivestockProduct` returns; the milk result's `revenueCents` does not include it, so the milk check cannot be reconciled from the tool response alone. See F-20.
6. **Standing moves but never prices milk.** `recordSaleReputation('processor', ...)` writes standing, yet `settledLotPriceCents` is called without any reputation input in this path, so processor standing never changes the milk quote. See F-18.

## Fixes

- Admit `sell_product` when any inventory lot belongs to a livestock product (or specifically milk), not only processed/value-added inventory.
- Allow fractional quantities for continuous mass units in `sellLivestockProduct`, matching `sellSpotLot` (`inventoryUnit` `lb`/`kg`/`L`).
- Apply the outlet ceiling in settlement or remove it from the readout; one number.
- Give each alternate outlet its own settlement semantics (donation: no cash, NAV-neutral; salvage/insurance: priced recovery), or rename them to buyer channels.
- Return the friction inside the sale result (or fold it into `revenueCents`).
- Pass processor standing into the milk quote if standing is meant to price milk; otherwise document that it is write-only for milk.
