# Stage 2 — Tool exposure

Design intent: `tools#Tool registry` and `public-api#Tool envelopes` require `sell_spot` to be registered, dispatcher-routable and callable from a fixed-seed run.

**Status: exposed and reachable; schema finding resolved at runtime. (source-verified + runtime-probed)**

`sell_spot` is an `OrderedToolDefinition` at `src/farmbench/tools/registry/markets-tool-sell-spot.ts:99-830` (`name:'sell_spot'` `:103`, `phase:'E'` `:106`), exported via `sellSpotToolEntries` (`:99`), spread into `marketsToolEntries` (`tools/registry/markets.ts:94,217`) and the global registry (`tools/registry.ts`). Dispatcher routing is by tool name through `runner/dispatcher.ts`. A `--seed 1` run can reach it in principle; no dispatcher run was executed here.

**Resolved finding (was F-02, now fixed):** the older sweep claimed the provider-facing schema advertised `priceCents` for `sell_spot`. Current `fallbackArgKeysFor` (`tools/input-schema-fallbacks.ts:881-900`) filters `REJECTED_PRICE_ARG_KEYS` (`:257-267`) unless explicitly allowed. Runtime probe (read-only): `fallbackArgKeysFor('sell_spot').includes('priceCents') === false`; remaining price-like keys are `priceCentsPerBu`, `price_basis`, `priceBasis`, `benchmarkRevenueCentsPerAcre`, `collateralValueCents`, `premiumChannel` — none of which the handler uses as an authoritative price. **runtime-probed.**

**Committed-artifact note:** `tools/input-schema-fallbacks.json` still lists `priceCents` in raw `tools.sell_spot`; the runtime generator strips it, so this is stale generated data rather than an exposed surface. Regenerate the JSON to remove the advertising drift.

Live chain: registry → `marketsToolEntries` → `sellSpotToolEntries` → `fallbackArgKeysFor` → dispatcher `invokeTool`.
