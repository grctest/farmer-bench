# Stage 8 — Settlement and evidence

Runtime probes exercise every clearing branch; the committed lens delta is a proxy.

**Runtime `[RP]` (seed 1, clock advanced to day 250).**
- `bidCents:1` → `AUCTION_BELOW_RESERVE`, reserve 8,413c, `ignoredArgs:['priceCents']`.
- `bidCents:8922` → `AUCTION_OUTBID`, top neighbour 9,072c, suggestion 9,072c.
- `bidCents:1000000` → `OK`, `won:true`, lease/parcel/field created, `bidSource:'first_price_sealed_bid'`.
- Day-1 bid → `AUCTION_NOT_OPEN` with opens/closes days, proving the window gate.

**Committed artifact `[CA]`.** `docs/reference/scripted-year-baseline.json` → `lensCounterfactuals` has `52-land-auction-farmer`, seed `3`, `nav`, `deltaCents:4000000`, `pass:true`. Transform: `landLens(... 'land parcel market value', ['won','lost'])` at `runner/lifecycle-drivers-environmental.ts:1374-1379` — a land-value proxy, not a bid replay.

**Bottom line.** Land-auction clearing is live, deterministic and observable through dispatcher probes. Only neighbour-bid discovery remains open.
