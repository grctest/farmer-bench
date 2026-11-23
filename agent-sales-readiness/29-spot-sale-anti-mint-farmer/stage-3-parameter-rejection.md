# Stage 3 — Parameter rejection

The anti-mint lens demands that a caller `priceCents` (or any quote field) cannot change proceeds and is rejected with an actionable error. The handler does reject `priceCents` before doing any work, and no other caller price key is read by the sale path, so proceeds cannot be caller-set. Two agentic defects remain: the generated schema advertises `priceCents` on `sell_spot`, inviting the very call that is rejected, and the rejection data names the field but no enabling tool or alternative action.

## What works

- `sell_spot` checks `input['priceCents'] !== undefined` before any quote, lien or inventory work and returns `code: 'INVALID_SALE'` with `field: 'priceCents'` and `reason: 'spot price is engine-controlled'` (`src/farmbench/tools/registry/markets.ts:185-194`). State is returned unchanged.
- The settlement price is never read from arguments: `price` comes from `counterpartySalePriceCents` with a catalog fallback (`markets.ts:200-210`), and `effectivePrice` comes from `settledLotPriceCents` plus a state-derived certification premium (`markets.ts:440-480`). Caller keys such as `price`, `unitPriceCents` or `salePriceCentsPerKg` are simply never consulted by this handler.
- The sibling contract tool applies the same rule: `sign_marketing_contract` rejects `input['price']`/`input['priceCents']` with "prices are engine-set" (`markets.ts:860-878`), and `sellLivestockProduct` rejects all `PRODUCT_PRICE_ARGS` aliases (stage 6). This makes caller-price rejection a registry-wide pattern, not a one-off.
- Dispatch validation cannot be bypassed by a renamed key: `normalizeToolArgKeys` only translates id aliases (`src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES`, [[lat.md/tool-domains#Argument normalization]]), none of which map into a price field.

## What is broken or missing for an AI agent

- **F-02 — the schema advertises the rejected field.** `priceCents` is in `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:251,329`), which `fallbackArgKeysFor` merges into **every** generated fallback schema (`:375-383`). `sell_spot` has no hand-written `inputSchema`, so `fallbackInputSchema` publishes `priceCents` as a legal property (`src/farmbench/tools/registry.ts:234-247,371-392`). An agent that faithfully follows the tool schema can send a price and be rejected. [[lat.md/tool-domains#Schema fallbacks]]
- **Validation is open on the dispatch path.** For generated tools without required-argument alternatives, `validationSchemaFor('markets')` omits `additionalProperties: false` (`registry.ts:214-231,385-392`), so even an unknown price alias reaches the handler; it is ignored rather than rejected. Only `priceCents` gets an explicit error.
- **No enabling tool in the rejection.** The `INVALID_SALE` data at `markets.ts:185-194` carries `field` and `reason` but no `enablingTool`, unlike `ELEVATOR_REJECTED`, which returns `enablingTool: 'manage_storage'` and `action: 'dry_batch'` (`markets.ts:361-374`). An agent has no machine-readable next step.

## How to fix

- Remove `priceCents` from `sell_spot`'s entry in the JSON fallback table (or add a per-tool denylist applied in `fallbackArgKeysFor`, `input-schema-fallbacks.ts:375-383`) so the provider-facing schema cannot express a price.
- Enrich the rejection at `markets.ts:185-194` with `enablingTool: 'get_market_offers'` (or `'manage_markets'`) and `action: 'bid'`, plus `acceptedArgs: ['lotId','crop','quantity']`, matching the pattern at `markets.ts:361-374`.
- Optionally reject any key from a shared sale-price denylist (reuse `PRODUCT_PRICE_ARGS`, `src/farmbench/tools/livestock/registry-livestock-sales.ts:101-110`) instead of silently ignoring aliases.

## Evidence

Source-verified: `tools/registry/markets.ts:185-210,361-374,440-480,860-878`; `tools/input-schema-fallbacks.ts:251,329,375-383`; `tools/registry.ts:214-247,371-392`; `tools/registry-types.ts#TOOL_ARG_ALIASES`; `tools/livestock/registry-livestock-sales.ts:101-110`. No fixed-seed probe called `sell_spot` with a price; the rejection is established from the live handler source. [[lat.md/error-model#Error model]] [[lat.md/tool-domains#Result codes]]
