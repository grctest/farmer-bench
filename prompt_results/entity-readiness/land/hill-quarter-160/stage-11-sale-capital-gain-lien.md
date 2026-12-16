# Stage 11 — Sale, capital gain and lien (`hill_quarter_160`)

Verdict: **Fully functional** [source-verified].

- Lien guard with payoff/release enabling tools; net cash after 2%; bounded capital gain; single NAV removal; no double sale; forced-liquidation basis shared.
- Trace: `leases.ts#sell_land`, `parcel-transfers.ts`, `scoring.ts#computeDetailedNav`.
