# Stage 3 — Parameter rejection

Design intent: `marketing-channels#Direct channels` and `compliance-trade#Certifications` imply the engine quote, not a caller field, is authoritative.

**Status: works; error message lacks an enabling tool. (source-verified)**

`attemptedSpotPriceArgs` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:91-96`) checks `IGNORED_SALE_PRICE_ARGS` (`engine/markets.ts:118-130`: `priceCents`, `price`, `price_cents`, `priceCentsPerUnit`, `price_per_unit`, `salePriceCents`, `premiumCents`, `premiumCentsPerUnit`, `underlyingPriceCents`, `markCents`, `markValueCents`). If any is present the handler returns before quote, certification or ledger mutation with `code:'INVALID_SALE'`, `rejectionCode:'CALLER_PRICING_IGNORED'`, `ignoredArgs` and `field` (`:187-199`). This is a hard early return, not a silent ignore.

**Gap (low, source-verified):** the payload names the rejected field but no enabling tool, unlike other sale gates that carry `enablingTool` (e.g. `:168`, `:278`). Fix: add `enablingTool:'sell_spot'` and `quoteField:'spotQuoteCentsPerUnit'` at `:192-197` so the agent knows which read to reconcile against.

Adjacent caller fields: `enforceDelivery:false` is reported ignored when the run enforces (`:792-794`); advice is accepted only as `signalRef`, never a value (`:129-151,568-575`). Note `priceCentsPerBu` is not in `IGNORED_SALE_PRICE_ARGS` and is silently ignored by `sell_spot` — add it to the rejected set for consistency.

Live chain: `attemptedSpotPriceArgs` (`:92`) → `IGNORED_SALE_PRICE_ARGS` (`markets.ts:118`) → early return (`:187-199`).
