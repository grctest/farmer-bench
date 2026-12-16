# Stage 11 — Sale, capital gain and lien (`crp_ready_strip_35`)

Verdict: **Fully functional** [source-verified].

- Lien guard with payoff/release tools, net cash after 2%, bounded capital gain, single NAV removal, no double sale, forced-liquidation basis.
- Trace: `leases.ts#sell_land`, `parcel-transfers.ts`, `scoring.ts#computeDetailedNav`.
