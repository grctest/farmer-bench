# Stage 2 — Acquisition and tenure (`crp_ready_strip_35`)

Verdict: **Partially functional** [source-verified].

- Buy/sell posts cash, mortgage, tenure and market value once; 2% closing; LTV floor; bounded capital gain.
- **Gap LAND-A (High)**: `fieldForParcel` drops `parcelFeatures`, so a bought strip loses `program_eligible` in the engine even though the catalog readout can still show it.
- **Gap LAND-B (Medium)**: starting-lease buyout priced from the catalog minimum (this parcel is currently that minimum).
- Trace: `parcel-transfers.ts`, `leases.ts#buy_land`, `land-auctions.ts#fieldForParcel`.
