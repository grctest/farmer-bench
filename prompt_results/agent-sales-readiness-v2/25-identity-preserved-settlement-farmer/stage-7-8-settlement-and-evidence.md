# Stages 7–8: settlement path and 365-day evidence

## Stage 7 — Settlement path

**Verdict: functional.**

`settle_specialty_contract` (`markets-specialty.ts:811`, action `settle_specialty`) requires a real `lotId` (`:900-911`) and caps quantity at the lot (`:993`). It then:

1. Applies byproduct, certification, lien, finished-good and elevator-saleability gates (`:912-984`).
2. Resolves the contract id and rejects a missing/unsigned contract (`:1001-1018`) or missing documents (`MISSING_DOCUMENT`, `:1019-1035`) or a re-settled lot (`ALREADY_SETTLED`, `:1036-1042`).
3. Derives identity and gates (`:1146-1162`).
4. Prices from engine market state (`marketPrice`, `:1248-1257`); caller `priceCentsPerUnit` is echoed in `ignoredArgs` and never used (`:1258`, `:1325-1327`).
5. Posts `ipPayableCents` (premium minus oversupply/shortfall) to cash/crop_sales (`:1402-1406`, `:1782-1804`) and consumes the lot (`consumeInventoryQuantity`, `:1595-1600`).
6. Binds the settled lot id onto the signed contract (`settledLotIds`, `:1864-1886`).

## Stage 8 — Settlement and evidence over a year

**Verdict: not verifiable at runtime; source-derived value flow is real.**

Because no dispatcher probe was authorized, I cannot show a fixed-seed 365-day run landing IP value in cash/NAV. What source proves:

- The IP premium is part of the posted payable, not a memo (`:1373-1406`, `:1782-1804`).
- Delivery deadlines are observable and point to the settlement tool (`observe-alerts.ts:554-571`).
- Downside pricing is not realized for failed lots (see stage 5), so the economic range an agent experiences is "premium or zero", not "premium or discount".

Runtime behaviour is **not re-probed**; a dispatcher probe on seed 42 / 365 days would be required to promote this stage to fully functional.
