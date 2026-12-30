# Orientation

## Scope

Do observation and market reads expose forward offers, all four variants and their fee bands before the sale is made?

## What the design says

- [[lat.md/marketing-channels]] — "Forward offers lock price with premiums, shortfall penalties, and buyer-default risk"; `FORWARD_PREMIUM_BPS` sets the premium and `forwardOfferPriceCents` quotes offers; `MIN_PRICE_FEE_BPS` caps minimum-price signing fees; the published fee-band menu is `contractFeeBandMenu`.
- [[lat.md/events-markets]] — contract pricing variants include forward, deferred-pay, HTA, basis and min-price; `price_hta` uses `priceHtaContract` and `adviceHtaDecision`.
- [[lat.md/finance]] — every settlement posts against the double-entry ledger.

## What is exposed (source truth)

| Read | What it surfaces | Evidence |
|---|---|---|
| `get_market_offers` (`src/farmbench/tools/registry/observe.ts:1832`) | per-crop `spotPriceCents`, `forwardPriceCents` (450 bps `forwardOfferPriceCents`), `buyers`, `deliverySlotsByBuyer`, `specialtyContractDocs` | `source-verified` + `runtime-probed` |
| `get_observation` (`src/farmbench/engine/observe.ts#buildObservation`, line 5509) | `sales` slice (lots / elevator / grade ladder), `deadlines` (incl. `contract:delivery:<id>`) | `runtime-probed` |
| `get_contract_terms` (`src/farmbench/tools/registry/quotes.ts:763`) | open contracts with `spotCents`, `offerCents`, `feeBands` (per contract) | `runtime-probed` after sign |
| `get_contract_settlement` (`src/farmbench/tools/registry/quotes.ts:819`) | settlement lines per contract | `runtime-probed` |
| `get_market_standing` (`src/farmbench/tools/registry/market-channels.ts:475`) | defaults, blacklist, counterparty standing | `source-verified` |

## Probe evidence (`--seed 1`)

- `get_market_offers` at day 1: `forwardOffers[Corn] = { spotPriceCents: 460, forwardPriceCents: 481, buyers: [spot_elevator, coop_contract] }`; the response has **no** `variants` field and **no** `feeBands` field (`offersHasVariantField: false`, `offersHasFeeBands: false`).
- `get_observation` at day 1: `salesKeys = [assetSales, elevator, gradeDiscountLadder, saleableLots]`; `contracts` slice is `null`.
- `get_observation` after all seven contracts were signed: `contracts` slice is still `null`.
- `get_contract_terms` after signing returns 7 contracts, each with the public fee-band menu (HTA lock 3c, HTA roll 4c, HTA shortfall 12.5c, basis lock 1c, min-price premium 22.5c, min-price service 4c) but **no top-level fee band** (`hasTopLevelFeeBands: false`) — so a fresh agent has no fee menu until it has already signed a contract.

## Findings

### F-01 (High) — `Observation.contracts` is permanently gated off by a writer-less counter

`buildSalesObservationSlices` (`src/farmbench/engine/observe-views.ts:2822`) emits the `contracts` slice only when `(marketPaths?.contracts ?? 0) > 0 || defaultMarkers.length > 0 || appealEvidenceReady`. Nothing in `src/` ever increments `marketSalePaths.contracts`: every site preserves `prior?.contracts ?? 0` (`market-channels.ts:1203,1434`, `community.ts:840`, `markets-tool-sell-spot.ts:895`, `markets-specialty.ts:1838,1979`, `food-safety-residue-lab.ts:367`, `market-system.ts:1137`). A normal run therefore never sees the contract fee-band slice, even with seven open contracts. Verified by probe: `observationDay1.contractsSlice = null`, `observationAfterSign.contractsSlice = null`.

**Fix:** in `src/farmbench/engine/marketing-contracts.ts#signForwardContract` (line 451), when the contract is appended, write `extendedSystems.marketSalePaths.contracts = (prior ?? 0) + 1`; alternatively gate on `(state.market?.contracts?.length ?? 0) > 0` in `buildSalesObservationSlices`.

### F-02 (High) — No read exposes the four variants or fee bands before signing

`get_market_offers` only quotes the vanilla `forwardPriceCents`. There is no per-crop HTA/basis/min-price quote, no `contractFeeBandMenu` in the response, and `get_contract_terms` returns an empty `contracts: []` when no contract exists (so its per-row `feeBands` is unreachable). Verified by probe: `offersHasVariantField: false`, `offersHasFeeBands: false`, `hasTopLevelFeeBands: false`.

**Fix:** add to `get_market_offers` in `src/farmbench/tools/registry/observe.ts:1832` a `variants` object per crop (`forward`, `hta`, `basis`, `min_price`) and a top-level `feeBands: contractFeeBandMenu()`; also return `feeBands` top-level from `get_contract_terms`.

### F-03 (Medium) — Contract-delivery deadline names the wrong enabling tool

`namedDeadlines` (`src/farmbench/engine/observe-alerts.ts:827-839`) publishes `contract:delivery:<id>` with `enablingTool: 'schedule_delivery'`. `schedule_delivery` only books an elevator receiving slot (`src/farmbench/tools/registry/logistics.ts:1371`) — it does not touch a forward contract. Contract delivery is automatic in `settleDueForwardContracts` (`src/farmbench/engine/market-system.ts:569`) when the delivery slot's phase completes. The read tool that explains the contract and its price is `get_contract_terms`.

**Fix:** point the deadline at `get_contract_terms` (or omit the enabling tool), and add an observation notice that states "forward contract <id> settles automatically in the <slot> phase of day <deliveryDay>".

## Status

- Evidence class: `runtime-probed` + `source-verified`.
- Outcome: **partial** — forward offers and buyer slots are visible; variants, fee bands and open contracts are not.
