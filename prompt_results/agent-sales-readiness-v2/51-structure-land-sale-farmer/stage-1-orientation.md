# Stage 1 — Orientation

Land and structure state is observable through dedicated reads, but no sale opportunity appears in the seed-1 `sales` slice.

**Verified `[SV]`.** `observe-views.ts:1141-1145` computes `parcelSaleNetCashCents(quote)` and attaches `enablingTool:'sell_land'` for owned parcels. `get_fields` and `get_observation` expose fields with `parcelId` and `cropStand`. Structure condition/resale is reachable via the machinery/observability read surface but is not in the sales slice.

**Observed `[RP]`.** Seed-1 `sales` contained only `energyExport`; opening parcel `home_place_40` is leased so no land quote is published; six structures carry resale values (barn 2,500,000c etc.).

**Fix.** Publish an owned-parcel sale row (already coded for owned parcels) and a `structures` sale slice with `enablingTool:'sell_structure'`.
