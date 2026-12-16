# Stage 2 — Acquisition and tenure (`river_bottom_80`)

Verdict: **Partially functional** [source-verified].

- `buy_land`/`sell_land` post cash, mortgage (`term_loan`), tenure and market value once; closing costs are 2% (`PARCEL_CLOSING_COST_PCT`); the LTV floor overrides a low caller down payment.
- Capital gain is floored at zero and quoted from a bounded annual revaluation (`parcelCapitalGainCents`, `revaluedLandQuoteCents`).
- **Gap LAND-A (High)**: `fieldForParcel` (`tools/registry/land-auctions.ts:45`) builds the acquired field without `parcelFeatures`, so a bought river-bottom field loses `flood_risk` for engine setback/water logic even though `get_field_status` can fall back to the catalog.
- Trace: `parcel-transfers.ts`, `leases.ts#buy_land`, `land-auctions.ts#fieldForParcel`, `scenario.ts:714`.
