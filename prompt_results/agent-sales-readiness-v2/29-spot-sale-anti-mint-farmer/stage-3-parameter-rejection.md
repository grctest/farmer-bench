# Stage 3 — Parameter rejection

**Status: works; error message lacks an enabling tool.**

`attemptedSpotPriceArgs` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:91-96`) filters the caller argument object against `IGNORED_SALE_PRICE_ARGS` (`engine/markets.ts:118-130`): `priceCents`, `price`, `price_cents`, `priceCentsPerUnit`, `price_per_unit`, `salePriceCents`, `premiumCents`, `premiumCentsPerUnit`, `underlyingPriceCents`, `markCents`, `markValueCents`. If any is defined, the handler returns before any quote, certification mutation or ledger post with `code:'INVALID_SALE'` and `data.rejectionCode:'CALLER_PRICING_IGNORED'`, `ignoredArgs` and `field` (`markets-tool-sell-spot.ts:187-199`). This is a hard rejection, not a silent ignore, and it happens before `state = certificationOutcome.state` at `:345`.

**Finding (low, source-verified):** the rejection `data` names the rejected field but not an enabling tool, unlike other sale gates (e.g. `ELEVATOR_REJECTED` at `:421-434` names `manage_storage`/`dry_batch`). An agent cannot tell from the error which tool or read exposes the authoritative quote. Fix: add `enablingTool:'sell_spot'` and `priceTool:'get_market_price'`-style guidance to the `INVALID_SALE` payload at `:192-197`.

Other caller-leveraged numeric fields: `enforceDelivery:false` is reported as ignored when the run enforces delivery (`:792-794`), `inspect` is ignored by `settle_elevator` (`tools/registry/logistics.ts:1955`), and advice is accepted only as a `signalRef`, never a value (`markets-tool-sell-spot.ts:129-151,565-575`).

Live-caller chain: `attemptedSpotPriceArgs` (`:92`) → `IGNORED_SALE_PRICE_ARGS` (`markets.ts:118`) → early return (`:187-199`). Source-verified, not runtime-probed.
