# Stage 6 - Sale call

Question: call `sellLivestock` through the dispatcher; is the engine-derived quote authoritative and a caller-supplied price rejected?

## What works

- Exposure: `manage_livestock` is registered in `src/farmbench/tools/livestock/livestock.ts:88-110` and the `sell` action routes to `sellLivestock` (`src/farmbench/tools/livestock/registry-livestock.ts:2720`, handler table at 3598).
- The quote is engine-derived: `cullClassForHerd` + `cullPriceCurve` from herd state, then welfare and transport multipliers (`registry-livestock.ts:2585-2630`, `2786-2815`).
- Caller price inputs (`priceCentsPerHead`, `priceCentsPerKg`) are collected into `ignoredPriceArgs` and echoed in `ignoredArgs`; `priceDefaulted` is always true (`registry-livestock.ts:2742-2754`, `3017-3021`). The engine price is what settles.
- Transport condition and hours are legitimate caller inputs and are priced through `processorTransportSettlement` rather than a caller multiplier (`registry-livestock.ts:2874-2930`).
- Commission is engine-derived (`commissionBps`, `registry-livestock.ts:2815-2825`) and caller `commissionBps`/`shrinkPct` are ignored (`ignoredTermsArgs`).
- Settlement posts net revenue to `cash` and `livestock_sales`, removes herd book value, and records reputation (`registry-livestock.ts:2960-3010`).

## What is broken or missing

- **Caller price is ignored, not rejected.** The sale still returns `OK`; only `ignoredArgs` signals that the price was discarded. An agent that supplies a price may believe it influenced settlement. See FB-47-01.

## Fix

Reject price-like arguments with a typed error (as `sellLivestockProduct` does with `INVALID_SALE` / "product price is catalog-controlled"), or return an explicit `IGNORED_ARGUMENT` warning instead of a bare echo.
