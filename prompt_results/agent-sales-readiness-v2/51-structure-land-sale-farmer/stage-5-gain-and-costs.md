# Stage 5 — Gain and costs

`parcelCapitalGainCents` and `parcelClosingCostsCents` are live settlement inputs; same-season gain is zero because revaluation starts at year 1.

**Verified `[SV]`.** `parcelClosingCostsCents` (`engine/parcel-transfers.ts:65-70`) charges `PARCEL_CLOSING_COST_PCT`; `parcelCapitalGainCents` (`:74-85`) floors gain at zero; `parcelSaleNetCashCents` (`:129-134`) deducts closing costs. `sell_land` calls all three at `leases.ts:861-898` and posts `professional_fees` plus `other_income` gain. `revaluedLandQuoteCents` (`:53-62`) returns `bookMarketValueCents` at `yearIndex === 0`.

**Runtime `[RP]`.** Buying and selling `crp_ready_strip_35` in the same season produced `salePriceCents:6,426,000`, `costBasisCents:6,426,000`, `capitalGainCents:0`, `closingCostsCents:128,520`, `netCashCents:6,297,480`. The gain mechanic is live but only realizes after a year index > 0.

**Fix.** Disclose the year-1 revaluation gate in the sale result or observation quote so an agent does not expect a same-season gain.
