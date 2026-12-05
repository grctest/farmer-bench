# 3 Land acquisition — Fully functional at source level (source-verified)

| Tool | Handler → engine |
|---|---|
| `get_land_auctions` / `bid_on_land_auction` (`tools/registry/land-auctions.ts:121,234`) | internal `settleLeaseAuction` helper called by bid handler (`:367`) — not itself an agent tool (prompt note verified); first-price sealed bid, engine reserve/closing, ignoredArgs for caller price |
| `buy_land` (`tools/registry/leases.ts:708`, closed inputSchema: parcelId/parcel_id anyOf, financed, amountCents) | catalog pricePerAcre × acres; `parcelClosingCostsCents` (`engine/parcel-transfers.ts:85`, 2%); financed down-payment floored at `parcelMinimumDownPaymentCents` (PARCEL_MAX_LTV_PCT) with `downPaymentOverridden`+ignoredArgs (`:789`); cash check → INSUFFICIENT_FUNDS; ledger land debit / cash credit / term_loan credit (`:830`); `recordPurchaseBasis(totalCents)`; owned parcel with `revaluedLandQuoteCents` market value + mortgageBalance; new plantable field via `nextFieldId` monotonic scan (`:220`) |
| `sell_land` (leases.ts:963) | lien guard first; tenure owned only; growing-stand block PRECONDITION_FAILED + terminate_crop/harvest_field enabling (`:1015`); price=`parcelSaleQuoteCents` (`parcel-transfers.ts:138`) revalued; basis `parcelCostBasisCents`; gain `parcelCapitalGainCents:94` floored ≥0; net `parcelSaleNetCashCents`; caller salePrice/costBasis → ignoredArgs; removes parcel+its fields |

Duplicate ownership: buy refuses held parcel (`ALREADY_HELD :755`) except
starting-lease buyout (tenure flip, lease retired, scheduled rent removed
`:916`). Field ids: `nextFieldId` max-scan survives sell-then-rebuy.

Engine-owned economics verified: no caller price/basis path in either handler.
