# Stage 4 - Forage sale: is `sell_forage` live and the engine quote authoritative?

## Intended

`sell_forage` should be reachable, settle cash, and refuse caller prices.

## Source

`sell_forage` (`tools/registry/markets.ts:688-880`):

- Validates `product` in `{hay, silage}` and a positive `quantityKg`; finds the named lot or the first matching lot; refuses `INVENTORY_SHORT` when it lacks quantity.
- Gates: `lotConsumptionBlock` (hold/quarantine/traceability), `lienSaleGuard`, `contractReviewBlock`, `forageLotSaleBlockReason` (`WET_BALING_COMBUSTION_RISK`).
- Prices from the catalog base price and the lot's tested RFV/spoilage/book value (Stage 3), optional certification premium, then `sellSpotLot(... 'cash' ...)` posts the cash sale.
- Caller price/grade/crop keys are echoed in `ignoredArgs` (`FINISHED_GOOD_PRICE_ARGS`, `IGNORED_SALE_PRICE_ARGS`, `grade`), never used.

## Assessment

Works: the sale is exposed and settlement is authoritative. Caller price keys are ignored rather than rejected (F4, low) - consistent with the project's `ignoredArgs` convention, but a closed schema would be clearer.

Runtime: not re-probed.
