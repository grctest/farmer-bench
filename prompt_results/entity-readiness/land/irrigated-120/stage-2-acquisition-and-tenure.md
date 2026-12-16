# Stage 2 — Acquisition and tenure (`irrigated_120`)

Verdict: **Partially functional** [source-verified].

- Buy/sell posts cash, mortgage, tenure and market value once; 2% closing; LTV floor; bounded capital gain.
- **Gap LAND-A (High)**: `fieldForParcel` drops `parcelFeatures`, so after buying this pivot parcel `field.parcelFeatures` is empty and `water-operations.ts` (line 647) can no longer see pivot service identity; the catalog fallback in the readout can mask the engine loss.
- **Gap LAND-B (Medium)**: starting-lease buyout priced from another parcel.
- Trace: `parcel-transfers.ts`, `leases.ts#buy_land`, `land-auctions.ts#fieldForParcel`, `water-operations.ts`.
