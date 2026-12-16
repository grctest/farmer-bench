# Stage 11 — Sale, capital gain and lien (`home_place_40`)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Lien gate | `sell_land` asks `lienSaleGuard`; pledged collateral refuses with `SALE_REQUIRES_LIEN_RELEASE` and the payoff/release enabling tool | Pass |
| Net cash | `parcelSaleNetCashCents` deducts the 2% closing cost | Pass |
| Capital gain | `parcelCapitalGainCents` floors at zero; posted through the land-sale gain path | Pass |
| NAV removal | Parcel leaves `land.parcels` and `computeDetailedNav` in the same settled state | Pass |
| No double sale | A sold parcel is no longer held; a second sale returns `UNKNOWN_PARCEL`/`ALREADY_HELD` semantics | Pass |
| Forced liquidation | `forcedLiquidationBreakdown` shares the terminal NAV basis | Pass |

Trace: `tools/registry/leases.ts#sell_land`; `parcel-transfers.ts`; `scoring.ts#computeDetailedNav`. No finding.
