# Stage 2 — Acquisition and tenure (`hill_quarter_160`)

Verdict: **Partially functional** [source-verified].

- `buy_land`/`sell_land` post cash, mortgage, tenure and market value once; 2% closing; LTV floor enforced; bounded capital gain.
- **Gap LAND-A (High)**: `fieldForParcel` (`tools/registry/land-auctions.ts:45`) drops `parcelFeatures` on acquisition (this parcel has none, so the impact here is the shared mechanic, not a lost flag).
- **Gap LAND-B (Medium)**: starting-lease buyout is priced from the catalog minimum of another parcel.
- Trace: `parcel-transfers.ts`, `leases.ts#buy_land`, `land-auctions.ts#fieldForParcel`.
