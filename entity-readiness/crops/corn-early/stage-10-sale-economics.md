# Stage 10 — Sale economics by quality grade (`corn_early`)

**Stage verdict:** Partially functional (technical support). Spot/co-op/direct/food-hub/logistics outlets settle from persisted truth with caller prices ignored and the specialty spread aliased from `corn`; the `ip_corn` premium is unreachable through the natural `corn_early` seed path (CE-02). Economic result: not verifiable.

## Evidence matrix

| Material claim | Evidence class | Source symbol / file:line | Result |
|---|---|---|---|
| 460¢/bu spot reference; alias `corn_early → corn` for market price | committed-artifact / source-verified | `catalog/data/crops/corn_early.json:64-68`; `engine/markets.ts#marketCrop:523-526`; `engine/scenario.ts:381-383` | Pass |
| Channels spot_elevator, co-op, direct_csa, food_hub settle via one price authority | source-verified | `tools/registry/markets-tool-sell-spot.ts:82`, `market-channels.ts:639-665`, `markets-specialty.ts:1022-1041`, `logistics.ts:993-1201` | Pass |
| `settledLotPriceCents` caps lot book value at graded market quote; no caller price | source-verified | `engine/market-sale-paths.ts#settledLotPriceCents:108-182`; `attemptedSpotPriceArgs` `sell-spot:123-135` | Pass |
| `specialtyCropEconomicsBand` corn_early alias has no live caller | source-verified | `engine/crop-quality.ts:654-675` (CE-09) | Low drift |
| IP `+50¢/bu`, 2% off-type tolerance, spread alias from corn | source-verified | `engine/specialty-contracts.ts#ipPremiumCents`, `#offTypeToleranceMet`, `#SPECIALTY_PROGRAMME_TERMS:584-609`; CE-02 | Partial |
| `sell_spot scheduleHaul:true` and `sell_product` redirect agree | source-verified | `tools/registry/markets.ts:540+` (crop product returns `redirect:['sell_spot','settle_elevator']`); `lat.md/tool-catalog.md:29`; `logistics.ts` haul path | Pass |
| Buyer standing/reputation moves price/terms by published bands | source-verified | `counterpartySalePriceCents`, `reputationPriceMultiplier` via `settledLotPriceCents.counterpartyScore` (`sell-spot:430-431`, `market-sale-paths.ts:122-136`) | Pass |
| Lower grade / wetter lot earns less cash | source-verified | `gradeAdjustedPriceCents` (`market-sale-paths.ts:60-69`), mycotoxin sample grade (`sell-spot:381-393`), shrink/drying (`:340-376`) | Pass |
| −4% seed premium is an upfront ledger cost; 96% yield and 55% disease flow through | source-verified | `tools/registry/inputs.ts:119-138`; `crop-completion.ts:596, 644`; CE-01 (disease dead) | Partial |

## Full trace

**Public tool / action + exact schema.** `sell_spot` (markets, E, generated closed schema; accepts `crop`, `quantity`/`qty`, `lotId`/`lot_id`, `destination`/`buyer`, `scheduleHaul`, `enforceDelivery`, `dryGrain`; caller price keys are rejected via `attemptedSpotPriceArgs`) — `sell-spot.ts:82-135`. `sell_product` for a crop returns validation rejection with `redirect:['sell_spot','settle_elevator']` (`tools/registry/markets.ts:540+`). Co-op/direct/CSA/food-hub tools in `market-channels.ts` and IP settlement in `markets-specialty.ts` use generated closed schemas with `lotId`, `quantity`, `programmeId`, `contractId`; caller `priceCents`/`discountCents` are ignored and echoed in `ignoredArgs` (`markets-specialty.ts:1074-1105`).

**Registration / availability predicate.** All sale tools registered once; E phase for spot; `sell_product` livestock-only via `LIVESTOCK_ONLY_TOOLS` (`registry.ts:485-516`) so crop calls get the redirect rather than an opaque not-found. Buyer standing/lien gates run before cash movement (`sell-spot:93-121`, `engine/market-system.ts#lienSaleGuard`).

**Handler.** `sellSpotToolEntries` resolves quote (`marketCrop('corn_early')='corn'`, `sell-spot:141-151`), finds the explicitly graded lot by id (`:159-181`), computes shrink/drying/mycotoxin (`:340-393`), calls `settledLotPriceCents` with engine price and state-derived standing (`:397-432`), and posts cash/receivables.

**Engine mutation.** Inventory lot quantity decremented, cash/receivables/ledger posted once per sale (`sell-spot.ts:445-678`); `sellSpotLot` (`engine/markets.ts:654`) settles an explicitly identified graded lot; collection and buyer-default markers recorded (`engine/marketing-contracts.ts#settleDueCollections`).

**Scheduler / Night caller.** `createMarketSystem` runs in the `markets` slot of `runTick` (`tick.ts:26-41`) and applies delivery-window misses/collections at night (`engine/market-system.ts#applyDeliveryWindowMisses`); finance night sweeps receivables (`lat.md/finance-night.md`).

**Persisted state + invariants.** Sale ledger is double-entry (`engine/ledger.ts#postLedgerEntry:132`); `assertLedgerBalanced`, cash == `finance.cashCents` checked by `assertStateInvariants` (`invariants.ts:89`). A rejected lot is not decremented.

**Observation / alert.** `get_field_status` / lot readers publish grade, moisture, test weight, storage risk; `get_profit_levers` lists outlets with prerequisite tools; buyer standing and lien blockers return specific enabling tools (`appeal_contract_default`, `release_lien`).

**Ledger / NAV settlement.** Cash and receivables post through `postLedgerEntry`; NAV reads cash/receivables and graded inventory (`engine/scoring.ts#scoreFarmRun:813`, `#computeDetailedNav`). `specialtyCropEconomicsBand` is not part of this path (CE-09).

**Exact source symbols.** `engine/market-sale-paths.ts#settledLotPriceCents:108`, `#qualityAdjustedPriceCents:61`; `engine/markets.ts#marketCrop:523`, `#sellSpotLot:654`; `tools/registry/markets-tool-sell-spot.ts:123-151, 340-432`; `tools/registry/market-channels.ts:639-665`; `tools/registry/markets-specialty.ts:1022-1041, 1074-1105`; `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS:584`.

**Gate assessment.** Exposed/Reachable/Executed/Effective/Observable/Settled: Pass. Effective partial for IP premium (CE-02) and advisory spread (CE-09). Economic viability: Not verifiable.
