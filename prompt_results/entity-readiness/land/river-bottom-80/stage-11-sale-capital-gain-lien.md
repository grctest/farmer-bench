# Stage 11 — Sale, capital gain and lien (`river_bottom_80`)

Verdict: **Fully functional** [source-verified].

- `sell_land` asks `lienSaleGuard` (pledged collateral refuses with `SALE_REQUIRES_LIEN_RELEASE` and an enabling tool), posts net cash after 2% closing, posts the bounded capital gain, removes the parcel from NAV once, and cannot sell it twice.
- `forcedLiquidationBreakdown` shares the terminal NAV basis.
- Trace: `tools/registry/leases.ts#sell_land`, `parcel-transfers.ts#parcelSaleNetCashCents`, `scoring.ts#computeDetailedNav`.
