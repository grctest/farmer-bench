# Order placement

## Scope

Does `place_limit_order` record intent only, with no cash at placement (the named suspect seam)?

## Evidence

- `source-verified`: `src/farmbench/tools/registry/markets.ts#place_limit_order` validates a product or `inventoryLotId`, a positive quantity, a positive crossing threshold, a expiry via `resolveLimitExpiry`, and bushel-only eligibility. It appends a `kind: 'limit_order'` row to `state.scheduled`, returns `status: 'resting'`, `fillsAt: 'night_close'`, `fillSimulated: false` and `cashEffectCents: 0`. It never writes to finance, inventory or the ledger.
- `runtime-probed` (`--seed 1`, morning day 1): placing `place_limit_order` for 1,000 bu corn at a 1c threshold left `cashCents = 10,000,000`, `receivables = 0`, NAV = `22,597,700` and elevator standing `50` unchanged; the only state mutation was the scheduled row `SCHED-0-1-0001`.
- `runtime-probed`: an order with neither `inventoryLotId` nor `productId` is rejected with `VALIDATION_ERROR` ("a limit order needs an inventoryLotId or a productId"); an order without a positive quantity is rejected with "quantity must be positive".

## What works

- Placement is purely intent-recording and the response explicitly says it will fill only at the Night close.
- Ambiguous, zero-quantity and unknown-lot orders are rejected before they can reach the Night queue.
- `cancel_limit_order` and `amend_limit_order` are live sibling tools; cancellation removes the row and records a bounded notice, amendment changes only threshold/quantity/expiry in place.

## What is broken or missing

- `src/farmbench/runner/scripted.ts#SALES_MECHANIC_SPECS.limit_order_fill` is stale: it calls `place_limit_order({priceCents: 50_000, expiresDay: 30})` with no lot/product and no quantity. Running the scripted scenario returns `VALIDATION_ERROR` and never exercises a fill (`runSalesMechanicScenario('limit_order_fill', '1')` probe).
- `place_limit_order` has no explicit `inputSchema`; it uses the shared fallback argument set (`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`), which is much wider than the handler reads. The dispatcher still validates the handler's core fields, but the provider-facing schema does not document the actual required shape.

## Fix

- Fix the scripted scenario to name an injected lot or product and a positive quantity and expiry, e.g. `{ inventoryLotId: 'L-P7-CORN', productId: 'corn', quantity: 100, priceCents: 1, expiresDay: 30 }`, and add it back to `SALES_MECHANIC_CORE_SCENARIOS` once it passes.
- Add an explicit closed `inputSchema` on the `place_limit_order` definition in `src/farmbench/tools/registry/markets.ts` covering `inventoryLotId`/`lotId`, `productId`/`crop`, `quantity`, `priceCents`/`priceCentsPerBu` and the expiry aliases.

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Runtime probe: seed 1 placement (cash/NAV unchanged), ambiguous order rejection, scripted scenario failure
- Outcome: **functional intent-only placement; scripted fill scenario broken**
