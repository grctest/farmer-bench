# Stage 2 — Order placement — limit-order-price-provenance farmer

**Status: WORKS — intent is recorded; no cash at placement is correct.**

## What works
- `place_limit_order` (`tools/registry/markets.ts:308-355`) validates bushel-only crops/lots, builds a `kind:'limit_order'` scheduled item with `amountCents` (the crossing threshold from `priceCents`), `expiresDay`, `productId`, `quantity`, `inventoryLotId`, and returns `status:'resting'`, `fillsAt:'night_close'`, `cashEffectCents:0`. The no-cash-at-placement behavior is deliberate because fill happens at the Night close. (**source-verified**)
- Caller price is only a threshold; execution uses the engine quote (stage 6). (**source-verified**)

## Broken / missing
- `expiresDay` defaults to `state.clock.day` (`:335`), so an omitted expiry produces an immediately-due order that can only fill on that evening's close. (**source-verified**)
- No stop variant is accepted. (**source-verified**)

## Fix
- Default expiry to a published multi-day horizon (e.g. 7 days) and add an explicit `orderType:'limit'|'stop'` with a documented trigger.

## Evidence
- `tools/registry/markets.ts#place_limit_order`; `engine/market-system.ts#settleLimitOrdersNight` due-day logic at `:1303-1307,1377-1401`.
