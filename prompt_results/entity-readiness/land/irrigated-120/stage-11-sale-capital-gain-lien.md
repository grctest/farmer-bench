# Stage 11 — Sale, capital gain and lien (`irrigated_120`)

Verdict: **Fully functional** [source-verified].

- Lien guard, net cash after 2%, bounded capital gain, single NAV removal, no double sale, forced-liquidation basis.
- Trace: `leases.ts#sell_land`, `parcel-transfers.ts`, `scoring.ts#computeDetailedNav`.
