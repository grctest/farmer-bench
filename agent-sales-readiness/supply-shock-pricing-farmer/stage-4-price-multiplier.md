# Stage 4 — Price multiplier

The agent expects a supply shock to re-quote the affected input and, under this sales lens, to move the value of what it sells. The helper composes correctly and is genuinely called on the **input order** path, but it is never called on a sale, the ship's fuel path uses a hardcoded price, and in `standard` there is no shock to multiply at all. The re-quote is structurally input-only.

## What works

- `supplyShockPriceMultiplier` (`src/farmbench/engine/supply-shocks.ts:108-127`) composes active multipliers; a committed isolated probe showed a `1.5` fuel shock returning `1.5` (`agent-readiness-v3/fuel-logistics-farmer/stage-6-shock-cover.md:8`). [[lat.md/events-markets#Supply shocks and competitors]]
- The multiplier is applied to real input orders: `placeInputOrder` consumes it at `src/farmbench/engine/input-market.ts:605` (and `:588`), together with rationing at `:581-604` (`agent-readiness-v3/seed-supply-refuge-farmer/stage-4-shocks.md:12`; [[lat.md/machinery-labor#Inputs and upkeep]]).
- Macro-adjusted input pricing is live for indexed products: `MACRO_COUPLING_BETAS` sets fertilizer 0.35/0.25 and diesel 0.10/0.60 (commodity/energy) and a seed-1 probe showed corn −6.09% moving all indexed quotes (`agent-readiness-v3/input-bulk-buyer-farmer/stage-2-macro-pricing.md:7`).
- Sale prices themselves are well protected: `sell_spot` rejects caller price marks (`src/farmbench/tools/registry/markets.ts:187-195`) and settles from the lot's authoritative value via `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:104` ([[lat.md/enterprise-economics#Chains and sale paths]]).

## What is broken or missing for an AI agent

- **F-02 — no output-commodity shock can re-quote a sale.** `supplyShockPriceMultiplier` is consumed only by input orders (`src/farmbench/engine/input-market.ts:588,605`); the crop-sale quote path `counterpartySalePriceCents` (`src/farmbench/engine/market-system.ts:778-792`) has no shock factor, and the catalog contains no output-commodity category (`agent-readiness-v3/price-forecast-marketer-farmer/stage-5-timing.md:20`; `agent-readiness-v3/seed-supply-refuge-farmer/stage-4-shocks.md:18`). A shocked grain sale settles at the unshocked engine quote.
- **F-03 — the live fuel path bypasses the multiplier.** `refuel` / `orderYardFuel` / `scheduleFuelDelivery` price from hardcoded `DIESEL_PRICE_CENTS_PER_L + FUEL_DELIVERY_FEE_CENTS_PER_L` (`src/farmbench/engine/machinery.ts:588-590`; `src/farmbench/tools/registry/machinery-logistics.ts:314-315,474-477,552-553`), and the only production multiplier callers are `input-market.ts:605` and the read-only `get_supply_shocks` tool (`agent-readiness-v3/fuel-logistics-farmer/stage-6-shock-cover.md:15`). A 1.5× fuel shock leaves the delivered litre price unchanged.
- **F-01 — in `standard` there is no multiplier to apply.** The shock system is gated to `realism_v1` (`src/farmbench/engine/systems.ts#catalogSystemOptions:68-77`; `agent-readiness-v3/input-bulk-buyer-farmer/stage-5-shocks.md:13`), and every seed order in the seed-1 probe reported `priceMultiplier:1, priceShockApplied:false` (`agent-readiness-v3/seed-supply-refuge-farmer/stage-4-shocks.md:21`).
- The documented helper set `supplyShockSubstitutes` (`:142-155`) is not mapped to an orderable SKU, so a re-quote has no real reroute action (`agent-readiness-v3/seed-supply-refuge-farmer/stage-4-shocks.md:28` fix 4).

## How to fix

1. Share one catalog/shock/macro-aware quote helper between `placeInputOrder` and the yard-fuel tools (`machinery-logistics.ts`), keyed on `productId: 'diesel'`, `category: 'fuel'`; remove the hardcoded 120 c/L base or make it an explicit catalog fallback (`agent-readiness-v3/fuel-logistics-farmer/stage-6-shock-cover.md:23`).
2. If the sales lens is intended, add catalog entries with an output-commodity category and apply a **bounded** shock factor inside `counterpartySalePriceCents` / `settledLotPriceCents` so a shocked sale moves cash; keep the existing caller-price rejection intact. If not, correct [[lat.md/events-markets#Supply shocks and competitors]] to say "input-cost context only".
3. Make `supplyShockSubstitutes` resolve to a purchasable SKU so a re-quote is actionable through `order_input`.
4. Add a seed-1 counterfactual asserting that a shocked fuel/fertilizer order pays a different price than an unshocked control when shocks are enabled (Stage 8).

## Evidence

Committed source-verified artifacts: `agent-readiness-v3/seed-supply-refuge-farmer/stage-4-shocks.md:12,18,21,28`; `agent-readiness-v3/fuel-logistics-farmer/stage-6-shock-cover.md:8,15,23`; `agent-readiness-v3/price-forecast-marketer-farmer/stage-5-timing.md:20,27`; `agent-readiness-v3/input-bulk-buyer-farmer/stage-2-macro-pricing.md:7`; `agent-readiness-v3/input-bulk-buyer-farmer/stage-5-shocks.md:13`; `agent-readiness-v3/crops-only-farmer/findings-and-fixes.md:69`. Source symbols: `supply-shocks.ts#supplyShockPriceMultiplier:108-127,#supplyShockSubstitutes:142-155`; `input-market.ts:581-612`; `machinery.ts:588-590`; `market-system.ts#counterpartySalePriceCents:778-792`; `markets.ts:187-195`; `market-sale-paths.ts#settledLotPriceCents:104`. Runtime seeded probe unavailable (environment EIO), see folder README.
