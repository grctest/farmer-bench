# Stage 6 — Sale call

Calling the sale through the public dispatcher must use an engine-authoritative quote and reject a caller-supplied price. This **works and is verified in all three sale paths**: `sellLivestock`, `cull_livestock` and `sellLivestockProduct` each ignore or reject caller prices and price from catalog-backed engine helpers. The remaining reachability problem is schema exposure of the *legitimate* pricing inputs (`cullClass`/`monthsLate`) and the absence of a cull-specific opportunity that would tell the agent to call the tool.

## What works

- `sellLivestock` reads `priceCentsPerHead`/`priceCentsPerKg` only to build `ignoredPriceArgs` (`src/farmbench/tools/livestock/registry-livestock.ts:1206-1216`) and returns them in the result (`:1430`); revenue uses `defaultCullPriceCentsPerHead` (`:1217-1225`) and `cullPriceCurve` (`:1232-1240`). The comment at `:1203-1205` states the intent explicitly. The same pattern exists in `cull_livestock` (caller price collected at `animal-care.ts:710-719`, engine price at `:721-729`, `ignoredArgs` returned at `:775`).
- `sellLivestockProduct` is stricter: any key in `PRODUCT_PRICE_ARGS` (`price`, `priceCents`, `priceCentsPerUnit`, `priceCentsPerKg`, … — `src/farmbench/tools/livestock/registry-livestock-sales.ts:103-113`) returns `INVALID_SALE` with `reason: 'product price is catalog-controlled'` (`:159-171`). [[lat.md/tool-catalog#Markets and logistics]]
- The engine price is catalog-derived: `defaultCullPriceCentsPerHead` (`src/farmbench/engine/livestock-breeding.ts:136-155`) uses `DEFAULT_CULL_PRICE_CENTS_PER_KG` (`:119-128`, e.g. dairy/beef 233c/kg, feedlot 463c/kg) × species weight × condition score. The two live callers never pass `priceCentsPerKg`, so even the helper's optional caller-price input is not exercised.
- Grade/welfare/certification multipliers reach cash on the product path: `baseRevenueCents` multiplies catalog price by certification premium, welfare multiplier, buyer channel and lot quality (`:585-591`), all validated safe-integer/positive (`:636-642`).
- Dispatcher wiring is real: `sellLivestockProduct` is imported into `registry/markets.ts:65` and invoked by `sell_product` (`:1119`), re-exported from `registry-livestock.ts:1460-1466`; `send_to_processing` is a separate live route (`registry/markets.ts:1358-1444`). The broad dispatch validation schema (`registry.ts:295-303,390`) tolerates the handler's full arg surface.

## What is broken or missing for an AI agent

- **Legitimate pricing inputs are missing from the advertised schema.** `cullClass` and `monthsLate` are absent from `fallbackArgKeysFor('manage_livestock')` (Stage 5), so the engine's timing discount (`cullPriceCurve`, `livestock-ration.ts:1090-1124`) defaults to `prime` for a schema-driven agent. Caller-price rejection works, but the *authoritative* price can only be the prime schedule.
- **No price/quote read tool before sale.** There is no `get_cull_quote` read that returns `defaultCullPriceCentsPerHead`/`cullPriceCurve` output with the enabling tool; the agent must sell blind. `get_welfare_report` (`animal-care.ts:495-518`) exposes the welfare score and premium multiplier but not the cull price. [[lat.md/events-markets#Market report rhythm]]
- **Result data is rich but not surfaced in observation.** `ignoredArgs`, `cullClass`, `cullMultiplier`, `netRevenueCents`, transport scores are returned by the tool call (`:1425-1445`) but no active-learning/observation field records that a cull sale occurred or what price was achieved.
- **Availability gate:** `sell_product` is in `LIVESTOCK_ONLY_TOOLS` (`registry.ts:461-471`), so the product-sale route is advertised only once a herd exists — correct, but the generic `herd` profit opportunity is the only cue (Stage 1).

## How to fix

1. Extend `TOOL_ARG_KEYS_BY_NAME['manage_livestock']` with `cullClass`, `monthsLate`, `priceCentsPerHead`/`priceCentsPerKg` (the latter two as explicitly-ignored compatibility keys) so the advertised schema matches the handler; keep the broad dispatch validation schema.
2. Add a read-only `get_cull_quote` tool that calls `defaultCullPriceCentsPerHead` + `cullPriceCurve` with state-derived weight/condition and returns the exact `manage_livestock action=sell` args.
3. Add a `cull_sale` opportunity with `enablingTool: 'get_cull_quote'` and surface last cull price/multiplier in `get_observation` result data.
4. Keep and test the caller-price rejection: a seeded call with `priceCentsPerHead: 999999` must still settle at the engine quote.

## Evidence

Source-verified: `registry-livestock.ts:1203-1216,1217-1240,1425-1445`; `animal-care.ts:710-719,721-729,775`; `registry-livestock-sales.ts:103-113,159-171,585-591,636-642`; `livestock-breeding.ts:119-128,136-155`; `livestock-ration.ts:1090-1124`; `registry/markets.ts:65,1119,1358-1444`; `registry-livestock.ts:1460-1466`; `registry.ts:295-303,390,461-471`; `input-schema-fallbacks.ts:376-383`; `animal-care.ts:495-518`. Wiki links: [[lat.md/tool-catalog#Markets and logistics]], [[lat.md/tool-domains#Schema fallbacks]], [[lat.md/events-markets#Markets and prices]]. Probe note: the single `--seed 1` probe did not call a cull sale; caller-price rejection is source-verified only.
