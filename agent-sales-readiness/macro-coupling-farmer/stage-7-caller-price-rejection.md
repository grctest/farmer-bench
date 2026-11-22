# Stage 7 — Caller-price rejection

The agent's edge depends on the engine quote winning: if a provider can hand the tool a favourable "macro-adjusted" price, the pass-through is cosmetic. On every path audited here, caller prices are either structurally impossible or explicitly rejected. This stage **works**, with one schema-surface caveat.

## What works

- `order_input` (`src/farmbench/tools/registry/inputs.ts:36-244`) has **no price argument at all**. Its handler reads product, quantity, supplier, variety, delivery day, supplier stock, refuge and seed-lot options (`:38-243`); `placeInputOrder` then derives `unitPriceCents` from catalog `base_price`, supply-shock multiplier, macro betas, bulk tiers and seed cleaning share (`input-market.ts:525-612,624-679`). A caller-supplied macro-adjusted price has nowhere to enter.
- `sell_spot` explicitly rejects a caller price: any `priceCents` argument returns `INVALID_SALE` with reason `spot price is engine-controlled` (`src/farmbench/tools/registry/markets.ts:185-194`), and the price comes from `counterpartySalePriceCents` / catalog base (`:201-217`). [[lat.md/marketing-channels]]
- The same policy holds on the graded and finished-good sale paths: `FINISHED_GOOD_PRICE_ARGS` names price aliases the handler never honours (`markets.ts:80-88`), `settledLotPriceCents` derives sale value from the lot (`src/farmbench/engine/market-sale-paths.ts`, cited in [[lat.md/enterprise-economics#Chains and sale paths]]), and the elevator path refuses caller quotes with an explicit comment that a caller quote "would let the agent set its own elevator" price (`src/farmbench/tools/registry/logistics.ts:613-625`). [[lat.md/marketing-channels#Elevator and freight]]
- Buyer standing is earned, not priced by the caller: `recordSaleReputation` (`src/farmbench/engine/reputation.ts:154`, documented in [[lat.md/community-welfare]]) fires on settled sales from `logistics.ts:887` and `advanced-systems.ts:541`, and scores appear in `Observation.reputation` (`observe.ts:518-523`).

## What is broken or missing for an AI agent

- **F-07 — loose fallback schemas.** `src/farmbench/tools/input-schema-fallbacks.ts:115-237` merges `COMMON_TOOL_ARG_KEYS` into *every* tool's generated schema via `fallbackArgKeysFor` (`:240-247`); that shared set includes `priceCents` (`:193`), `priceCentsPerBu` (`:99`) and `salePriceCentsPerKg` (`:194`). A provider can therefore emit a price field on `order_input` and receive no error — the value is silently ignored rather than explicitly rejected. Correctness holds; the contract is confusing.
- There is no `order_input`-specific price rejection (unlike `sell_spot`) and no response field confirming "caller price ignored", so an agent cannot distinguish "my price was used" from "ignored" without reading source.

## How to fix

1. Return `INVALID_ORDER` with `{ field: 'priceCents', reason: 'input price is engine-controlled' }` from the `order_input` handler when any of the price aliases is present, mirroring `sell_spot` (`markets.ts:185-194`).
2. Narrow `COMMON_TOOL_ARG_KEYS` / regenerate `input-schema-fallbacks.json` so mutation tools that derive prices do not advertise price keys; keep the broad set only for tools that accept them ([[lat.md/tool-domains#Tool domains#Schema fallbacks]]).
3. Add a response field `priceSource: 'engine'` on `order_input` results so the agent can audit quote provenance.

## Evidence

`inputs.ts:36-244`; `input-market.ts:525-612,624-679,824-851`; `markets.ts (registry):80-88,185-217`; `logistics.ts:613-625`; `input-schema-fallbacks.ts:99,115-237,240-247`; `reputation.ts:154` with callers at `logistics.ts:887` and `advanced-systems.ts:541`. Runtime seeded probe unavailable (environment EIO), see folder README.
