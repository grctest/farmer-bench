# Stage 7 — Caller-price rejection

A core anti-forgery requirement is that an agent cannot mint money by passing its own price to the sale tool; the realized price must come from the engine's seasonal quote. `sell_spot` rejects a `priceCents` argument outright and sources `price` from `counterpartySalePriceCents`; downstream settlement again ignores caller marks. This stage passes in substance. The only finding is a narrow hardening gap: the explicit rejection checks one argument spelling, while other aliases are silently ignored (still safe, but inconsistent with the "reject" claim).

## What works

- `sell_spot` checks `if (input['priceCents'] !== undefined)` and returns `code: 'INVALID_SALE'` with `reason: 'spot price is engine-controlled'` before any quote or settlement (`src/farmbench/tools/registry/markets.ts#marketsToolEntries:185-194`). [[lat.md/tool-catalog#Tool catalog#Markets and logistics]]
- The price actually used is assigned only from engine state: `const quote = counterpartySalePriceCents(state, COUNTERPARTY.elevator, marketCrop)` then `const price = quote > 0 ? quote : (cropDefinition?.base_price?.amount_cents ?? 0)` (`tools/registry/markets.ts:200-217`). `counterpartySalePriceCents` reads `marketPrice(state.market ?? createMarketState(), crop)` and multiplies by a bounded `reputationPriceMultiplier` (`src/farmbench/engine/market-system.ts#counterpartySalePriceCents:819-833`; `src/farmbench/engine/reputation.ts#reputationPriceMultiplier:61-63`).
- The agent prompt states the rule explicitly: "any caller priceCents is ignored" (`src/farmbench/providers/prompt.ts#PROMPT_TEMPLATE_LINES:88-99`).
- `settledLotPriceCents` is documented and implemented so "neither input can be set by a sale caller", capping an ungraded lot's stale book value at the graded market quote (`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:101-192`, especially `:152-184`). The `sell_spot` tool passes only state-derived fields into it (`tools/registry/markets.ts:440-480`).
- The sibling `sign_marketing_contract` rejects both `price` and `priceCents` and derives the contract price from the crop catalog (`tools/registry/markets.ts:860-920`), and `sell_product`/`sell_forage` ignore caller price-like arguments in favour of catalog prices (`tools/registry/markets.ts:80-151,994-1027,1030-1078`). [[lat.md/tool-domains#Tool domains#Schema fallbacks]]

## What is broken or missing for an AI agent

- **F-06 — alias coverage is narrow.** The `sell_spot` guard only rejects the exact key `priceCents` (`tools/registry/markets.ts:185-194`). Aliases such as `price`, `price_cents`, `unitPriceCents` (the set enumerated for finished goods at `tools/registry/markets.ts#FINISHED_GOOD_PRICE_ARGS:80-88`) are not rejected; they are simply never read, so no caller mark reaches settlement. This is safe but produces a misleading "success" instead of a domain rejection, which can confuse an agent probing which arguments are honoured.
- **The engine-quote path still contains a catalog fallback.** If `counterpartySalePriceCents` returns 0 (no quote / no `state.market`), `sell_spot` uses the crop catalog `base_price.amount_cents` (`tools/registry/markets.ts:209-217`). That is not caller-controlled, but it means a forged price is not the only way the realized price can diverge from the live seasonal close.
- **Forged prices are not covered by an exploit probe in the fixed-seed artifact.** `docs/reference/scripted-year-baseline.json` records a profitable=false year with one lot but no caller-price-forgery case; validity exploit bots (`src/farmbench/validity/exploits.ts`) target round-trip/spread strategies, not arbitrary price arguments ([[lat.md/validity-evidence#Validity evidence#Capabilities and disclosure]]). The guarantee rests on source review plus unit tests of the helpers.

## How to fix

- Reject the full price-alias set in `sell_spot` (reuse `FINISHED_GOOD_PRICE_ARGS` plus `price`, `priceCents`, `price_cents`) with a single `INVALID_SALE` data payload listing `ignoredArgs`, mirroring the `sell_product` finished-good path (`tools/registry/markets.ts:1063-1076`).
- Add a dispatcher-level fixed-seed probe: invoke `sell_spot` with `priceCents: 1`, `price: 999999`, `unitPriceCents: 999999` and assert the returned `priceCentsPerUnit`/`effectivePriceCentsPerUnit` equal the engine quote and that `revenueCents` matches `sellSpotLot` settlement.
- Make the zero-quote case explicit (a `NO_SPOT_QUOTE` domain rejection naming `get_market_offers`) instead of silently substituting catalog base price.

## Evidence

`src/farmbench/tools/registry/markets.ts#marketsToolEntries:156-217,80-151,440-480,860-920,994-1078`; `src/farmbench/engine/market-system.ts#counterpartySalePriceCents:819-833`; `src/farmbench/engine/reputation.ts#reputationPriceMultiplier:61-63`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:101-192`; `src/farmbench/providers/prompt.ts:88-99`; `docs/reference/scripted-year-baseline.json`. Runtime seeded probe unavailable (environment EIO), see folder README.
