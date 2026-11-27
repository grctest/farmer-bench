# Stage 6 — Sale call

Caller-supplied prices are accepted for compatibility but reported as ignored; the engine quote is authoritative. The advertised schema now carries cull timing keys, closing a major v1 gap.

## What works

- `sellLivestock` reads `priceCentsPerHead`/`priceCentsPerKg` only to list them in `ignoredArgs` (`src/farmbench/tools/livestock/registry-livestock.ts:1263-1276`) and prices from state (`:1277-1321`). Result data includes `priceSource:'cull-value-default'` and `ignoredArgs` (`:1535-1545`).
- `manage_livestock`'s advertised fallback schema now includes `cullClass`, `monthsLate`, `head`, `headCount` and `transportCondition` (`src/farmbench/tools/input-schema-fallbacks.json#tools.manage_livestock`), so a native tool caller can express the cull timing economics that v1 said were unreachable.
- `sellLivestockProduct` hard-rejects any price-like key (`PRODUCT_PRICE_ARGS` at `registry-livestock-sales.ts:133-142`, guard at `:215-226`), so a `sell_product` cull-cow sale cannot be caller-priced either.
- Dispatch validation uses the broad `VALIDATION_ARG_KEYS` (`src/farmbench/tools/registry.ts:300-309,396`) while the provider-facing schema is closed per tool (`:239-252`), a deliberate two-tier design documented in [[lat.md/tool-domains#Schema fallbacks]].

## What is broken or missing for an AI agent

- **`animalIds` is not in the generated `manage_livestock` schema.** It exists in broad `all` validation keys but not in `tools.manage_livestock` (`input-schema-fallbacks.json`), so a provider-driven agent cannot scope a sale to individual animals — the negative test of Stage 7 is unreachable from the advertised surface.
- The `ignoredArgs` mechanism is silent about *why* the price was ignored; the agent gets the key name but no `priceSource` explanation until it reads the full result.
- `cull_livestock` (`animal-care.ts:820-828` processing path) and `sellLivestock` use different pricing/booking paths; an agent choosing between them gets different cash timing with no shared quote tool.

## How to fix

- Add `animalIds`, `animal_ids`, `cohortId` and `tag` to `TOOL_ARG_KEYS_BY_NAME['manage_livestock']` so scoped sales are expressible in the provider schema.
- Include `enginePriceCentsPerHead`, `priceSource` and `ignoredReason` in result data for both cull paths.
- Add a single `get_cull_quote` read tool used by both.

## Evidence

Source-verified: `registry-livestock.ts:1263-1321,1535-1545`; `input-schema-fallbacks.json#tools.manage_livestock` and `#all`; `registry.ts:239-252,300-309,396`; `registry-livestock-sales.ts:133-142,215-226`. Runtime probe unavailable (F-09).
