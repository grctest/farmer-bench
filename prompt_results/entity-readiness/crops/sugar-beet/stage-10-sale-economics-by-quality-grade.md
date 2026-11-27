# Stage 10 — Sale economics by quality grade

**Stage verdict: Fully functional for price integrity; partially functional for
sugar-beet-specific grade transparency and contract discovery.** No caller price can
mint money, grade discounts reach cash through multiple outlets, and US No.1/2/sample
settle differently; the contract fallback haircut is silent to the agent.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate(s) |
|---|---|---|---|
| Coop contract 4,800¢/t | `sugar_beet.json:64-68`; channel `markets.json:32-40` | source-verified | Exposed |
| `GRADE_DISCOUNTS` | `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS:22-37` (`US No. 1` 0, `US No. 2` .02, `sample` .15) | source-verified | Effective |
| `settledLotPriceCents` | `market-sale-paths.ts#settledLotPriceCents:108-174` — payable = min(lot book value, graded market quote) `:162-168` | source-verified | Effective |
| `buildSettlementTicket` | `src/farmbench/engine/elevator.ts#buildSettlementTicket:1036`, called `src/farmbench/tools/registry/logistics.ts:561`; legacy `elevatorSettlementCents` **no internal caller** | source-verified | Partial |
| Every outlet uses settled pricing | callers: `markets.ts#sellSpotLot:623`, `markets-tool-sell-spot.ts:397`, `market-channels.ts:665`, `markets-specialty.ts:1041`, `logistics.ts:1201` | source-verified | Effective |
| Caller price ignored | `markets.ts#IGNORED_SALE_PRICE_ARGS`; `markets-tool-sell-spot.ts:75,130` echoes `ignoredArgs`; price from `counterpartySalePriceCents` `:142-151` | source-verified | Effective |
| Freight/tare/shrink | `sellSpotLot` `dryingFeeCents`, `scaleShrinkQuantity` (`markets.ts:661-673`); elevator freight `PROVISIONAL_FREIGHT_CENTS_PER_KM`; tare in lot `quantityFactor` | source-verified | Effective |
| Grade-to-cash | US No.2/sample grade discount applied to market quote; lot book value already carries 0.75–1.2 factor | source-verified | Effective |
| `contractSettlementMode` / 0.8 fallback | `timing-curves.ts#contractSettlementMode:813`, `#CONTRACT_FALLBACK_FACTOR:822`; applied `crop-completion.ts:952-955,1141` | source-verified | Effective but invisible (SB-11) |

## Full trace

- **Public tool / action + schema**: `sell_spot` (`markets`, `E`, args `crop|cropId|lotId|lot_id|qty|quantity|price|priceCents|scheduleHaul|enforceDelivery`) `src/farmbench/tools/registry/markets-tool-sell-spot.ts:82`; `sell_direct`/`sell_product` (`markets`) `market-channels.ts`; `sell_bulk_lot`, `settle_elevator`, `haul_load` in `logistics.ts`; forward/coop contract tool in `markets.ts:360-394`.
- **Registration / availability predicate**: `availableToolsForState` phase gates `sell_spot` to Evening (`registry.ts:498`); `redirect: ['sell_spot','settle_elevator']` for crop products (per `lat.md/tool-catalog.md`).
- **Handler**: `sellSpotLot` resolves lot by id, applies settled price, drying/shrink, freight, standing, posts cash/receivables; caller price args filtered.
- **Engine mutation**: inventory quantity reduced once; ledger balanced posting; buyer standing adjusted.
- **Scheduler / Night caller**: `settleDueCollectionsNight`, `market-system.ts#applyDeliveryWindowMisses`; Night finance composer.
- **Persisted state + invariants**: ledger balanced (`assertLedgerBalanced`); lot consumption guarded; `assertNonNegativeInteger` on sale quantity.
- **Observation / alert**: `get_spot_quote`, `get_quality_schedule`, `get_contract_terms`, `get_contract_settlement` (`quotes.ts`); no contract-fallback notice (SB-11).
- **Ledger / NAV settlement**: cash/receivables posted; NAV counts cash and remaining inventory.
- **Evidence class**: source-verified; committed-artifact for the profit flags context.

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass |  |
| Reachable | Pass | Coop channel covers sugar_beet. |
| Executed | Pass |  |
| Effective | Pass | Grade/value factor/no-mint verified (SV). |
| Observable/recoverable | **Partial** | Grade bands and contract haircut not agent-visible (SB-01, SB-11). |
| Settled/durable | Pass | Cash posts once; invariants guard double-sale. |
| Repeatable/economical | Pass (tech) |  |

Findings: **SB-11**, **SB-01**, **SB-08** (dead `elevatorSettlementCents`).
