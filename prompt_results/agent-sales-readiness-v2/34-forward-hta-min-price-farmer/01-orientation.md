# Stage 1 — Orientation

Persona: an AI agent on day 1 of a seed-1 season, deciding which forward sale rails exist before
committing grain. Question: do observation and market reads expose forward offers, all four
variants and their fee bands?

## What the docs promise

- `lat.md/marketing-channels.md` (`Forward contracts and collections`) says forward offers lock
  price with premiums and that `FORWARD_PREMIUM_BPS` quotes offers, while the fee bands for HTA
  locks/rolls/shortfalls, basis, minimum-price and deferred-pay live in `CONTRACT_FEE_BANDS`.
- `lat.md/events-markets.md` (`Contracts and futures`) says the variants are forward, deferred-pay,
  HTA, basis and min-price, and that `price_hta` is a live action.
- `lat.md/tool-catalog.md` (`Markets and logistics`) puts `sign_marketing_contract`,
  `get_contract_terms` and `get_contract_settlement` in the markets group.

## What the code actually exposes

**Works (source-verified):**
- `src/farmbench/tools/registry/observe.ts#get_market_offers` returns `forwardOffers` per crop with
  `spotPriceCents`, `forwardPriceCents` (= `forwardOfferPriceCents(spot)`), `buyers` and
  `deliverySlotsByBuyer` (lines 1716–1766). On seed 1 corn is spot 460 / forward 481.
- `src/farmbench/tools/registry/quotes.ts#get_market_channels` returns every catalog channel with
  crop scope, premium, capacity and gate state (lines 277–366).
- `src/farmbench/tools/registry/quotes.ts#get_contract_terms` returns signed contracts with
  `spotCents`, `offerCents` and the full `feeBands` menu (lines 722–776), and
  `#get_contract_settlement` returns variant, price, shrink, drying, shortfall and posting account
  (lines 778–813).
- Contract delivery/payment deadlines reach the observation deadline wall through
  `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (lines 626–652).

**Broken or missing for an agent (source-verified + runtime-probed):**
1. **No variant menu before signing.** `get_market_offers` publishes only the plain forward price.
   There is no read that shows the HTA quote, basis band, min-price floor band or their fee bands
   until a contract already exists (`get_contract_terms`). The four variants are discoverable only
   from the `sign_marketing_contract` description text.
2. **The fee-band menu is unreachable on day 1.** `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`
   (lines 1922–1938) adds `slices.contracts` only when contracts/default markers/appeal evidence
   exist, and `buyerStanding` fee bands only when counterparties survive pruning. Runtime probe on
   seed 1: `buildObservation(state).sales` is `undefined`; the unbudgeted draft has keys
   `saleableLots, buyerStanding, assetSales, elevator, buyerTerms`, and
   `src/farmbench/engine/observe-views-slices.ts#boundSalesSlices` prunes all of them under the
   900-character budget. The prune order (`observe-views-slices.ts#SALES_SLICE_PRUNE_ORDER`)
   deletes `contracts` third, before `buyerStanding` and `saleableLots`, even though contracts is the
   persona-critical slice.
3. **Channel rows point at the wrong enabling tool.** For non-direct channels
   `get_market_channels` reports `enablingTool: 'sell_spot'` (quotes.ts line 355–356), while the
   actual contract rail is `sign_marketing_contract`. The `coop_contract` channel's 2% premium is
   also display-only on the contract path (see stage 2).
4. **The provider schema hides the variant arguments** (see [02-signing.md](02-signing.md)): a
   schema-driven agent cannot express `type`, `buyer`, `quantity`, `deliveryDay` or `paymentDay`,
   so the variants are not just hard to see, they are hard to invoke.

## How to fix

- Add a variant block to `get_market_offers`: per crop and channel, the engine forward offer, the
  ±10% min-price floor band (`FORWARD_TERM_BANDS.floorBandBps`), the ±50c basis band
  (`basisMaxAbsCentsPerBu`) and the fee bands from `contractFeeBandMenu()`.
- Give `get_market_channels` a contract-aware `enablingTool` (`sign_marketing_contract` for
  elevator/co-op channels) instead of always `sell_spot`.
- Move `contracts` ahead of `buyerTerms`/`marketing` in `SALES_SLICE_PRUNE_ORDER`, or exempt it from
  the budget; at minimum do not let a 23-counterparty `buyerStanding` block evict the contract
  slice.
- Advertise the variant arguments in the `sign_marketing_contract` schema (stage 2 fix).

## Evidence

- `source-verified`: registry/observe.ts, registry/quotes.ts, observe-views.ts,
  observe-views-slices.ts as cited.
- `runtime-probed` (seed 1): `get_market_offers` corn `{spot:460, forward:481}`; opening
  `buildObservation(state).sales === undefined` while the unbudgeted draft carries five slices.
