# Forage sale

## Scope

Call `sell_forage` through the dispatcher; confirm the engine-derived quote is
authoritative and a caller-supplied price is rejected.

## What works (runtime-probed, seed 1)

`src/farmbench/tools/registry/markets.ts` tool `sell_forage` (order 51.9):

- Exposed and reachable: `availableToolsForState(state, 'morning')` includes
  `sell_forage`; the descriptor accepts `product: hay|silage`, `quantityKg`,
  `lotId`.
- **Caller price is rejected**: passing `priceCentsPerKg: 999999` returned
  `code: OK` with `ignoredArgs: ["priceCentsPerKg"]` and settled at the engine
  price (12¢/kg), `revenueCents: 1200` for 100 kg. `priceCents` was also ignored.
- Authoritative quote: the engine derives `marketPriceCentsPerUnit` from the
  catalog (`hay` 18¢/kg), `clamp(rfv/100)`, and `(1 - spoilage)`, then
  `settledLotPriceCents` takes `min(lot value/kg, gradeAdjustedMarket)`.
- Settlement: `sellSpotLot(..., settlementAccount 'cash', priceIsStateDerived true)`
  debits `cash` and credits `crop_sales` (probe ledger postings:
  cash 1200 / crop_sales 1200 and cash 1100 / crop_sales 1100).
- Multiple-lot guard: without a `lotId` and with >1 candidate it returns
  `VALIDATION_ERROR` listing `candidateLotIds`.

## Broken / missing

1. **Second, flat-price hay outlet.** `sell_bulk_lot`
   (`src/farmbench/tools/registry/manure.ts`) accepts hay (category `feed`,
   unit `kg`) and pays catalog **18¢/kg** regardless of RFV or lot book value.
   Probe seed 1: 100 kg hay → 1800¢ via `sell_bulk_lot`; the same lot via
   `sell_forage` paid 11–12¢/kg. It also bypasses wet-bale / storage quality
   and doesn't debit the provenance lot. A rational agent learns never to use
   `sell_forage` for hay.
2. **`sell_spot` also sells hay** at the phase-E spot path (probe: `priceCentsPerUnit
   18`, `revenueCents 1200` for 100 kg, 3¢ friction) — two live outlets plus
   `sell_bulk_lot`, so `sell_forage` is not the unique hay sale path the doc
   implies.
3. **`sell_forage` is not advertised as the enabling tool**: the hay
   `saleableLots` row says `enablingTool: "sell_spot"`.
4. **The obs quote is wrong**: `netQuoteCentsPerUnit 18` vs settled 11–12.
5. `sell_forage` only validates `product` ∈ {hay, silage}; it is not a seed or
   byproduct outlet despite the `sell_forage_byproduct` opportunity label.

## Fix

- Make `sellBulkLot` reject `hay`/`silage` (`productId` = forage) and point to
  `sell_forage` (or route it through `sellSpotLot` so RFV/lot value applies).
- Surface `sell_forage` as the enabling tool on hay saleableLots rows.
- Align the observation quote with `spotQuoteForLot`/`settledLotPriceCents`.

