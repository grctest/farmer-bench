# Stage 3 — Engine price curve

`defaultCullPriceCentsPerHead` and `cullPriceCurve` are authoritative in `sellLivestock`. The second cull outlet still prices off the flat listed value.

**Works `[SV]`.** `defaultCullPriceCentsPerHead` (`engine/livestock-breeding.ts:140`) converts species weight × price/kg × condition into a listed value. `cullPriceCurve` (`engine/livestock-ration.ts:1228-1264`) applies a class multiplier (`prime 1`, `aged_sow .4`, `open_cow .72`, `lame_ewe .55`, `spent_hen .25`) and a lateness slide up to 50%. `sellLivestock` calls both at `:2175` and `:2211`, with a catalog spent-hen floor (`:2218-2223`), so the realized `priceCentsPerHead` is engine-derived. Commission is also engine-owned via `auctionFeeSchedule` and settled buyer standing (`:2237-2245`).

**Broken `[SV][RP]`.** `cull_livestock` (`tools/registry/animal-care.ts:855-1007`) calls only `defaultCullPriceCentsPerHead` at `:929`; it never calls `cullQuoteForHerd` or `cullPriceCurve`, uses fixed standard transport (`:908-913`), no commission and no `recordSaleReputation`. Seed-1 probe: selling 5 head from `H-001` through `sellLivestock` with `transport:'poor', transportHours:30` posted 335 cents net; the same 5 head through `cull_livestock` posted 582 cents. Both outlets share the gate but not the curve or standing, so an agent can pick the better-paying outlet without changing herd condition.

**Fix.** Route `cull_livestock` through `cullQuoteForHerd(state, herd, context)` and the shared `auctionSettlement`/`recordSaleReputation` path, or retire `cull_livestock` and advertise `manage_livestock action:sell` from the cull observation slice.
