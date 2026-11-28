# Stage 2 — Premium

**Works (source-verified).** `directPremiumPct(headlinePremiumPct, standing)` (`src/farmbench/engine/direct-channels.ts:92`) scales the headline premium by standing/100; `directSalePriceCents(basePriceCents, headlinePremiumPct, standing)` (`:101-112`) computes `base * (1 + premium/100)` with positive-whole-cent validation. The live sale calls it with the catalog `price_premium_pct` and `getBuyerStanding(state, channelId).score` (`src/farmbench/tools/registry/market-channels.ts:728-729,928-932`), then `settledLotPriceCents` (`:933-944`) grades the lot before `sellSpotLot` posts cash (`:958-970`). So the engine-derived quote, not a caller number, is what settles.

**Caller price rejected (source-verified).** `FINISHED_GOOD_PRICE_ARGS` and `IGNORED_SALE_PRICE_ARGS` plus `grade`/`gradeId` are collected into `ignoredArgs` at `market-channels.ts:691-699`; any `priceCents`-style argument is therefore reported ignored and never used in `price`.

**Broken / missing.** No premium-stage defect. The suspected "advisory helper never called by the sale tool" seam is **resolved**: `directPremiumPct` has a live caller inside `directSalePriceCents`, which the tool calls.

**Fix.** None. Keep the single pricing chain so certification premia (`:945-947`) remain layered on an engine price.

Grounding: `lat.md/marketing-channels.md#Direct channels` (premium = headline × standing/100), `lat.md/community-welfare.md#Counterparty reputation`.
