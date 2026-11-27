# Stage 10 — Sale economics by quality grade (pumpkin)

Verdict: **Partially functional**. Grade-aware, caller-safe settlement is live across spot/direct/specialty; pumpkin-specific programme, contract gate, and unit-correct quote are not. Finding IDs: PF-02, PF-03, PF-11.

## Evidence matrix

| Claim | Evidence | Source symbol / file:line | Class |
|---|---|---|---|
| Base price 4¢/lb; ~$600/ac contract estimate | Pass (source) | `pumpkin.json:64-68` base_price 4¢/lb; `crop-quality.ts#specialtyCropEconomicsBand` band pumpkin `{yieldSpread:.25,costSpread:.18}` (`:663`); 25,000×4¢ ≈ $1,000/ac gross (source arithmetic, not runtime) | source-verified |
| `GRADE_DISCOUNTS`, `settledLotPriceCents`, `buildSettlementTicket` applied by every outlet | Partial | `market-sale-paths.ts#GRADE_DISCOUNTS:22-37`, `#settledLotPriceCents:108-182`; used in `markets-tool-sell-spot.ts:397`, `markets-specialty.ts:1041`, `market-channels.ts:665`, `logistics.ts:1201`, `engine/markets.ts#sellSpotLot:623`; `elevator.ts#buildSettlementTicket:755` is a live legacy lookup but `lat.md/marketing-channels.md:40` says the live grade discount is `gradeDiscountFromPriceCents` | source-verified |
| Bruised/immature lot earns less | Partial | grade reaches price via `qualityAdjustedPriceCents` (`market-sale-paths.ts:61-69`) and lot `valueCentsPerUnit`; immature grade absent for pumpkin (PF-04), stone bruise excluded (PF-10) | source-verified |
| Buyer cannot use caller-supplied price | Pass | `settledLotPriceCents` takes only state-derived fields; `dry_run` ignored-args for rate (`storage.ts:979-981`); forward prices clamped (`marketing-contracts.ts#signForwardContract`); `sell_direct` ignores caller prices (lat.md/crop-operations.md:57) | source-verified |
| Contract-gate prerequisite enforced before settlement | Fail | `CONTRACT_GATED_CROPS` includes pumpkin but path is a 0.8 fallback (`crop-completion.ts:950-955`), no hard gate at outlets (PF-02) | source-verified |
| `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR = 0.8` live | Pass | `timing-curves.ts#contractSettlementMode:813-819`, `#CONTRACT_FALLBACK_FACTOR:822`; applied in `crop-completion.ts:953-955` | source-verified |
| Specialty/direct channels for pumpkin | Partial | generic direct channels include pumpkin (`markets.json` channels 2/3/4); no pumpkin-specific `SPECIALTY_PROGRAMME_TERMS` entry (PF-03) | source-verified |
| Market quote unit matches lot unit | Fail | `markets.ts#BASE_PRICES.pumpkin.basePriceCents = 1500` per-bushel table (`:225-229`) vs lot `lb` at 4¢; `min()` in `settledLotPriceCents` prevents mint today but latent mismatch (PF-11) | source-verified |

## Full trace

- **Public tool/action + exact schema.** `sell_spot` (`tools/registry/markets-tool-sell-spot.ts`, `lotId|lot_id`, `crop`, `quantity`, `scheduleHaul`), `sell_direct`, `settle_elevator`/`sell_bulk_lot`, `sign_forward_contract`, `settle_specialty_contract`. `sell_product` on a crop returns validation rejection with `redirect:['sell_spot','settle_elevator']` (lat.md/tool-catalog.md:29).
- **Registration/availability predicate.** `marketsToolEntries` (registry.ts:149), `specialtyMarketToolEntries` (`:151`), `marketChannelsToolEntries` (`:152`), `logisticsToolEntries` (`:147`); dry_run market domain.
- **Handler.** `sell_spot` resolves the lot (`:280-292`), applies grain-only elevator gates (`:304-376`), computes `mycotoxinRisk` (`:381-389`), calls `settledLotPriceCents` (`:397`) then `sellSpotLot` (`:488`), state-derived `counterpartyScore`/`deliveryMissPenalty`.
- **Engine mutation.** `engine/markets.ts#sellSpotLot:654` decrements inventory and posts cash/receivable via ledger; `settledLotPriceCents` picks `min(booked value, grade-adjusted market quote)`.
- **Scheduler/Night caller.** `market-system.ts#createMarketSystem` night settlement of due forward contracts/limit orders (`:253-260`), delivery-window misses; no Night caller needed for spot sale.
- **Persisted state + invariants.** `market.prices`, `state.market.contracts`, `inventory` lot quantity/value, ledger entries; `assertStateInvariants` checks sale quantities (`invariants-sensing-marketing-water.ts:279-280`), ledger balance (`ledger.ts#assertLedgerBalanced`).
- **Observation/alert.** `get_market_prices`, `get_profit_levers`, `quotes.ts#cropSaleChannelsView` (`:267-306`) publishes channels with enabling `sell_direct`; sale result data echoes grade and settled price.
- **Ledger/NAV settlement.** `postLedgerEntry` debits cash/crop-sales and credits inventory; `scoring.ts` reads balances; lot removal reduces NAV inventory bucket.
- **Source symbols.** `engine/market-sale-paths.ts#GRADE_DISCOUNTS:22`, `#settledLotPriceCents:108`; `engine/markets.ts#sellSpotLot:654`; `tools/registry/markets-tool-sell-spot.ts:397-488`; `engine/timing-curves.ts#CONTRACT_GATED_CROPS:797`; `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS:584`.
- **Evidence class.** source-verified; gross figure is source-derived arithmetic.
