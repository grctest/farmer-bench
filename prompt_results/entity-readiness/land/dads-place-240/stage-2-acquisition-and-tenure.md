# Stage 2 — Acquisition and tenure (`dads_place_240`)

Verdict: **Partially functional** [source-verified].

- Buy/sell posts cash, mortgage, tenure and market value once; 2% closing; LTV floor enforced; bounded capital gain; a financed buy of a 240-acre parcel can be large enough that the line and down payment gates matter.
- **Gap LAND-A (High)**: `fieldForParcel` drops `parcelFeatures` on acquisition (none on this row, shared mechanic).
- **Gap LAND-B (Medium)**: starting-lease buyout from another parcel's minimum.
- Trace: `parcel-transfers.ts`, `leases.ts#buy_land`, `land-auctions.ts#fieldForParcel`.
