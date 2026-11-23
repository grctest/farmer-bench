# Stage 1 — Orientation

Before signing, the agent needs to see forward offers, the four variants and their fee bands, buyer delivery slots, lot grades and buyer terms. The read surface is partial: `get_market_offers` returns live spot/forward prices, buyers and delivery slots, and `get_market_standing` exposes counterparty standing, but the variant-specific quotes, the calibrated fee bands and the contract deadlines are not surfaced where the agent normally looks (`get_observation`).

## What works

- `get_market_offers` (`src/farmbench/tools/registry/observe.ts:1321-1371`) is phase `*` and returns per-crop `spotPriceCents`, `forwardPriceCents: forwardOfferPriceCents(spotPriceCents)` (`:1351`, engine helper at `src/farmbench/engine/marketing-contracts.ts:153-166`), `buyers` and `deliverySlotsByBuyer` from the catalog channels (`:1341-1356`). It also spreads `...market` into the result (`:1362`), so open contracts with `pricingVariant`/`htaPriced` are readable. [[lat.md/events-markets#Markets and prices]] [[lat.md/tool-catalog#Observation and memory]]
- `get_market_standing` (`src/farmbench/tools/registry/market-channels.ts:184-203`) returns `defaults`, `blacklistedBuyers`, `counterpartyStanding` and `directSales` — the only read tool for the buyer-standing state that settlement mutates.
- `buildObservation` publishes existing contract obligations as deadlines: `namedDeadlines` (`src/farmbench/engine/observe.ts:1687-1737`) pushes `contract_delivery` and `contract_payment` with `daysUntil` and receivable amounts for `open`/`pending_payment` contracts (`:1711-1736`). [[lat.md/tool-domains#Schema fallbacks]]
- The `contract_sale` opportunity exists in the published lever list with `tool: 'sign_marketing_contract'` and `requires: 'a buyer and a delivery window'` (`src/farmbench/engine/profit-opportunities.ts:266-270`), and is available whenever a field exists (`:396-399`). `buildObservation` emits up to eight opportunities (`observe.ts:45`, `:1215-1222`).
- Provider-facing argument keys for `sign_marketing_contract` and `price_hta` include `buyer`, `type`, `basis`, `floor`, `deliveryDay`, `maxMoisturePct`, `capacityBu` and `contractId` (`src/farmbench/tools/input-schema-fallbacks.json`, verified by parsing `tools.sign_marketing_contract` / `tools.price_hta`; merged via `ALL_TOOL_ARG_KEYS`/`COMMON_TOOL_ARG_KEYS` at `input-schema-fallbacks.ts:241-243,251-304`). [[lat.md/tool-domains#Schema fallbacks]]

## What is broken or missing for an AI agent

- **No fee bands or variant quotes.** `CONTRACT_FEE_BANDS` (`src/farmbench/engine/calibrated-finance.ts:37-45`) has no tool caller; `get_market_offers` returns only `forwardOfferPriceCents`, not an HTA lock price, a basis spread or a min-price floor quote. The four variants are described only in the `sign_marketing_contract` description string (`src/farmbench/tools/registry/markets.ts:797-798`). An agent cannot compare locked vs spot vs spread vs floor before committing.
- **Buyer standing is not in the default observation.** `buildObservation`'s `buyerStanding` field (`observe.ts:222,760`) is apiary-specific; grain `counterpartyStanding` is never read there. The agent must know to call `get_market_standing` separately, so a blacklist or standing hit after a shortfall is easy to miss.
- **The contract opportunity is easy to crowd out.** `contract_sale` carries relevance `5` when the co-op is inactive (`profit-opportunities.ts:498-502`), sorts behind anything in a newly active domain (`:526-539`), and is only one of eight visible opportunities (`observe.ts:45`). This is notice-only guidance, not an enabling signal tied to a concrete offer.
- **Grade and moisture are not part of the offer view.** `get_market_offers` returns no grade table; `GRADE_DISCOUNTS` (`src/farmbench/engine/market-sale-paths.ts:22-37`) is applied in settlement but is not readable, so the agent cannot predict the haircut on a `US No. 3` lot.

## How to fix

- Extend `get_market_offers` (`registry/observe.ts:1327-1369`) with a `contractQuotes` array derived from `contractPricingType` and `CONTRACT_FEE_BANDS`: per-buyer `htaLock`, `basisLock`, `minimumPricePremium`, `minimumPriceService` and `shortfallAdder` cents/bu, plus a `previewCents` for each of the four variants.
- Add `counterpartyStanding`/`blacklistedBuyers` and open-contract `pricingVariant`/`htaPriced` fields to `Observation` (`observe.ts:444`, built at `:1208-1224`) with `enablingTool: 'sign_marketing_contract'`, so orientation is one call.
- Raise `contract_sale` relevance when an open offer and deliverable inventory exist (`profit-opportunities.ts:396-399,498-502`) and include the grade haircut (`GRADE_DISCOUNTS`) in `get_market_offers`.

## Evidence

Source-verified: `registry/observe.ts:1321-1371`; `registry/market-channels.ts:184-203`; `observe.ts:45,222,760,1215-1222,1687-1737`; `profit-opportunities.ts:266-270,396-399,498-502,526-539`; `calibrated-finance.ts:37-45`; `market-sale-paths.ts:22-37`; `input-schema-fallbacks.json` (`tools.sign_marketing_contract`, `tools.price_hta`) and `input-schema-fallbacks.ts:241-243,251-304`. The single `--seed 1` probe was a `noop_loop` run (1460 steps, `navCents: 20052656`) and signed/settled no contract, so it is not contract-specific evidence; see folder README.
