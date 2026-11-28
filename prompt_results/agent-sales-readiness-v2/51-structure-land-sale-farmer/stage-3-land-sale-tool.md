# Stage 3 — Land sale tool

`sell_land` is exposed, reachable and settles an engine-derived quote; caller-supplied prices are ignored.

**Verified `[SV][RP]`.** `tools/registry/leases.ts:739-910+` registers `sell_land` at order 29.2. It rejects non-owned parcels (`:769-775`) and liens (`:754-768`), collects `salePriceCents`/`costBasisCents` into `ignoredArgs` (`:776-784`), derives the quote from `parcelSaleQuoteCents` + `revaluedLandQuoteCents` (`:823-848`) and basis from `parcelCostBasisCents` (`:849-860`). Seed-1 probe: `sell_land parcelId=home_place_40` (leased) → `VALIDATION_ERROR` with reason "only owned parcels can be sold"; after buying `crp_ready_strip_35`, selling with `salePriceCents:1, costBasisCents:1` → `OK`, engine price 6,426,000c, `ignoredArgs:['salePriceCents','costBasisCents']`, cash +6,297,480c.

**Fix.** None.
