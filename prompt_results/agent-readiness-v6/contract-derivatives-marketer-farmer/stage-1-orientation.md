# Stage 1 - Orientation

**Persona intent.** Before locking anything, the contract marketer must be able to see engine
offers, pricing variants, report days, cash bids, buyer standing, contracts, option positions and
margin state, without a caller-supplied price becoming truth.

**Evidence basis.** seed: none executed (source-only); rulesetId: `realism_v1`; opening scenario:
`standard` (`CANONICAL_OPENING_ID`); horizon: 365 days / 1,460 ticks. No dispatcher probe was run.

**Stage verdict: Partially functional.** Every read exists and is registered once, and every
marketing read is phase `*`. Two read-surface defects remain: several read tools advertise
paging/filter arguments their handlers never read (CDM-18), and `get_market_prices` dumps the whole
`MarketState` including every historical contract and close record.

## Evidence matrix

| Function | Public tool/action & schema | Registration / availability | Handler | Engine mutation | Night/scheduler caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Exact source symbols | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Spot prices / market state | `get_market_prices`, phase `*`, generated schema narrowed to paging keys only | `observeToolEntries`, order 19, domain `observe`, no prerequisite | returns `state.market ?? createMarketState()` | none (read) | none | `MarketState.pricesCents`, `priceProfiles`, `contracts`, `positions`, `closeHistory`; validated by `assertMarket` | full market object; no alert | none | `src/farmbench/tools/registry/observe.ts#get_market_prices` line 890; `src/farmbench/engine/markets.ts#MarketState` line 64 | source-verified |
| Report calendar / enable | `manage_markets` `action=calendar|enable`, phase `M/A/E` | `marketRhythmToolEntries`, order 114.0, domain `markets` | switch on `action`; `enable` calls `enableMarketRhythm` | `enable` stamps `extendedSystems.marketRhythm = {appliedReports: []}` | `advanceMarketRhythmNight` from `finance-system.ts` line 187 | `MarketRhythmState.appliedReports`; `marketRhythmStatus` reads persisted seam only | `marketRhythmAlerts` (only when opted in) | none directly; report step later moves market prices | `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries` line 48; `src/farmbench/engine/market-rhythm.ts#enableMarketRhythm` line 183; `#advanceMarketRhythmNight` line 195 | source-verified |
| Daily cash bid | `manage_markets` `action=bid` (`crop` or `lotId`) | same entry | `cashBidCents` around engine close or `spotQuoteForLot`; lot path rejects non-bushel lots | none | none | no write | returns `bidCents`, `unit`, `bidBasis`; `enablingTool: sell_spot` on lot path | caller `crop` is not in the exported schema (CDM-18) | `src/farmbench/engine/market-rhythm.ts#cashBidCents` line 268 | source-verified |
| Buyer standing / blacklist | `get_market_standing`, phase `*` | `marketChannelsToolEntries`, order 80, domain `markets` | returns `defaults`, `blacklistedBuyers`, `counterpartyStanding`, `directSales` | none | none | `extendedSystems.marketSalePaths`; validated by `assertMarketAndFlowerSeams` | full standing map | none | `src/farmbench/tools/registry/market-channels.ts#get_market_standing` line 442; `src/farmbench/engine/state/invariants-extra.ts#assertMarketAndFlowerSeams` line 3166 | source-verified |
| Option positions / margin | `get_options`, phase `*` | `advancedSystemsToolEntries`, order 111, domain `options` | maps positions with `intrinsicValueCents`, `markValueCents`, `maintenanceRequiredCents`, `marginCallCents`, `enablingTool: settle_option` | none | reads persisted nightly mark (`markOptionsToMarket`) | `options.positions`; `assertOptionsPosition` validates id/kind/side/quantity/status/margin | margin call visible | none | `src/farmbench/tools/registry/advanced-systems.ts#get_options` line 219; `src/farmbench/engine/state/invariants-advanced-systems.ts#assertOptionsPosition` line 676 | source-verified |
| Profit levers | `get_profit_levers`, phase `*`, read-only | `profitLeversToolEntries`, order 151.5, domain `finance` | `visibleValidatedProfitOpportunities` + `fullOpportunityReport` | none | none | none | marketing levers `contract_sale`, `hedge_futures`, `negotiation`, `market_rhythm`, `advice_sale` with prerequisite tools | none | `src/farmbench/tools/registry/profit-levers.ts#get_profit_levers` line 21; `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES` line 288 | source-verified |
| Contract terms read | `get_contract_terms`, phase `*`, read-only | `quotesToolEntries`, order 75.1, domain `markets` | lists contracts with `spotCents`, `offerCents`, fee bands, force-majeure claim status | none | none | reads `market.contracts`, `forceMajeure` | `enablingTool: roll_forward_contract` per row, `cancel_forward_contract` at top | none | `src/farmbench/tools/registry/quotes.ts#getContractTerms` line 722 | source-verified |
| Futures curve | `get_futures_curve`, phase `*` | `quotesToolEntries`, order 39 | term-structure rows from `futuresQuoteCents` | none | reads evening close | none | no alert | none | `src/farmbench/tools/registry/quotes.ts` line 149; `src/farmbench/engine/markets.ts#futuresQuoteCents` line 686 | source-verified |

## Trace and gate assessment

- **Exposed.** Each of the five named tools has exactly one registry entry (the frozen
  `TOOL_BY_NAME` index throws on duplicates). `get_market_prices`, `get_market_standing` and
  `get_options` are provider-visible with no placeholder flag. Phase/domain are correct.
  *Partial:* the exported schema for `manage_markets` does not admit `crop`/`cropId`, so `action=bid`
  without a lot cannot name a crop; `get_profit_levers` does not admit `focus`; and the paging
  arguments advertised on `get_market_prices`, `get_options` and `get_forecast_calibration` are not
  read by their handlers.
- **Reachable.** No prerequisite domain gates these entries (`activeDomains` only knows
  farm/livestock/apiary/bees/machinery/storage/manure/aquaculture), so a fresh `standard` opening can
  call all five. `manage_markets action=enable` is redundant inside a provider session because
  `createSession` already stamps the rhythm seam; outside a session it is the opt-in.
- **Executed.** The handlers run and return data; `enable` is the only mutation and it is
  idempotent (`enableMarketRhythm` returns state unchanged when the seam exists).
- **Effective.** Standing, contracts and margin are read from persisted state; the cash bid is a
  bounded ±2% noise over the engine close or the authoritative lot quote, never a caller price.
  `get_market_prices` exposes `pricesCents` as the settlement authority for other tools, so the read
  is the same truth settlement uses.
- **Observable and recoverable.** Reads disclose the enabling tool where relevant; the marketing
  observation slice (`observe-views.ts#buildSalesObservationSlices`, line 1979) surfaces the latest
  advice signal and plan status. There is no rejection path in a read beyond unknown ids.
- **Settled and durable.** No ledger or NAV movement; nothing to settle.
- **Repeatable and economical.** Reads are free and repeatable.

## Findings

- **CDM-18 (Low):** read-tool schemas advertise paging/filter arguments the handlers ignore. Provider
  schema for `get_market_prices` includes `cursor`, `limit`, `from_day`, `to_day`, `year_index`,
  `zone_id`; the handler takes no arguments. `get_options`, `get_forecast_calibration` and
  `get_market_standing` (`buyerId`, `contract_id`) have the same shape, while
  `get_profit_levers` reads `focus` without advertising it. The boundary accepts these keys
  because `handlerArgSurfaceFor` treats the generated raw key table as the handler surface
  (`src/farmbench/tools/input-schema-fallbacks.ts:680-698`), so the caller's filter is silently
  discarded rather than rejected. Detail and fix in `findings-and-fixes.md` (CDM-18).

## Notes that did not become findings

- `get_market_prices` returns the entire market including all contracts and up to 3,650 close
  records; this is payload bloat, not incorrect truth, and the observation/prompt layers bound what
  the model sees.
- `get_contract_terms` computes `forwardOfferPriceCents(spotCents)` for every contract; a contract
  on a crop with no positive quote would throw `RangeError` out of a read tool rather than refuse
  structurally. In the shipped catalog every contract crop has a quote, so this is a latent edge.
