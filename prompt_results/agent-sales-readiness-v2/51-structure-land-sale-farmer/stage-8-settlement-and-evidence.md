# Stage 8 — Settlement and evidence

Runtime probes cover both sale tools end to end; the committed lens delta is a proxy.

**Runtime `[RP]` (seed 1).**
- `sell_structure grain_bin_hopper priceCents:1` → `OK`, cash +761,000c, `ignoredArgs:['priceCents','transportCents']`.
- `sell_land home_place_40` (leased) → `VALIDATION_ERROR`.
- Buy `crp_ready_strip_35` then `sell_land salePriceCents:1` → `OK`, cash +6,297,480c, engine price 6,426,000c, `ignoredArgs` echoed.

**Committed artifact `[CA]`.** `docs/reference/scripted-year-baseline.json` → `lensCounterfactuals` has `51-structure-land-sale-farmer`, seed `3`, `nav`, `deltaCents:4000000`, `pass:true`. Transform: `landLens(... 'land parcel market value', {marketValueCents:8_000_000}, {marketValueCents:4_000_000})` at `runner/lifecycle-drivers-environmental.ts:1367-1373` — a land-value proxy, not a sale-tool replay.

**Bottom line.** Structure and land value flow is live, observable and settled. Remaining work is observation discovery and gain-timing disclosure.
