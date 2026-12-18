# Stage 10 - Sale economics by quality grade (`corn_early`)

Fixed scenario: seed `1` (declared, not executed), ruleset `realism_v1`, canonical `standard` opening, 365-day horizon. No runtime probe: runtime-probed = none; runtime behaviour not re-probed.

## Evidence matrix

| Gate | Result | Evidence | Evidence class |
|---|---|---|---|
| Spot reference 460 c/bu | pass | `corn_early.json` `base_price {460, bu, spot_reference}`; the market is keyed to `corn` (`marketCrop`, `markets.ts:770-774`), and opening base prices deliberately skip the `corn_early` duplicate key (`scenario.ts:642-670`) |
| Channels exist | pass | `spot_elevator`, `coop_contract`, `direct_csa`, `food_hub`, `elevator`, `processor`, `feed_mill` in `src/farmbench/catalog/data/grain-handling/receiving.json`; direct-channel tools in `market-channels.ts`/`direct-channels.ts` |
| `ip_corn` +50 c/bu | pass | `SPECIALTY_PROGRAMME_TERMS.ip_corn.premiumCentsPerBu = 50` (`specialty-contracts.ts:667-693`); settlement caps at `MAX_IP_PREMIUM_CENTS_PER_BU` 500 (`markets-specialty.ts:1354-1359`) |
| 2% off-type tolerance | pass | `OFF_TYPE_TOLERANCE_PCT` 2 (`specialty-contracts.ts`), read by `offTypeToleranceMet` in the identity gates |
| Speciality spread aliased from corn | pass | `SPECIALTY_BAND_SPREAD.corn_early = {yieldSpread:0.12, costSpread:0.08}` = corn's (`crop-quality.ts:1843-1844`) consumed by `specialtyCropEconomicsBand` (`:1852-1894`) |
| One settlement price authority | pass | `settledLotPriceCents` (`market-sale-paths.ts:476-720`); every outlet passes persisted lot evidence via `lotQualityPricingInputs` (`:185-232`) |
| No caller-supplied price | pass | caller prices are echoed as ignored at spot/elevator/direct/specialty (`markets-tool-sell-spot.ts`, `logistics.ts:1592-1595`, `markets-specialty.ts:1319-1374`); lot value is only a cost basis that can lower the quote |
| `sell_spot scheduleHaul:true` and `sell_product` redirect agree | pass | `scheduleHaul` branch at `markets-tool-sell-spot.ts:344-362`; raw-crop redirect `cropSaleRedirectFor` (`market-sale-redirect.ts:22-47`) |
| Buyer standing moves price/terms | pass | `getBuyerStanding` single accessor; `reputationPriceMultiplier` applied once in `settledLotPriceCents` (`:624-638`); delivery-miss penalty from the same standing |
| Lower grade / wetter lot earns less | pass | `GRADE_DISCOUNTS` canonical table (`grade-discounts.ts`); scale shrink and drying fee at the elevator (`logistics.ts:1636-1681`); `settlementGradeCapForLot` samples on mycotoxin |
| IP identity gates state-derived | pass | `deriveIdentityRecord` from seed chain, field, hygiene, bins (`markets-specialty.ts:254-359`); `specialtyIdentityGates` (`specialty-contracts.ts:1190-1263`) |
| -4% seed premium is a real upfront ledger cost | **partial** | Catalog `corn_early_95rm.seed_cost_premium_pct = -4`; the input price path applies it to a **1 cent/seed** base, where `applyPremiumMultiplier(1, -4)` rounds back to 1 (`catalog/varieties.ts:162-170`; `tools/registry/inputs.ts:243-262`). It bites only in the engine flat-cost fallback at planting (`registry-work-order-planting.ts:1127-1140`, engine 9,408 vs 9,800 c/ac). See CE-11 |
| 96% yield trait reaches the sale | pass (when SKU named) | `varietyYieldFactor` multiplies planting yield potential (`crop-completion.ts:1065`); catalog `yield_potential_pct` 96 via `resolveVarietyTraits` (`:416-457`) |
| 55% disease trait reaches the sale | **weak** | Only consumer is `pestWeight = 1 - 0.3 × 0.55` (`crop-completion.ts:1078-1087`), a ~1.8% relative difference vs corn's 60%, and zero when no variety is named. See CE-10 |

## End-to-end trace

| Step | Authoritative symbol | Detail | Evidence class |
|---|---|---|---|
| Tool/schema | `sell_spot`, `sell_direct`, `sign_specialty_contract`, `settle_specialty_contract`, `settle_elevator`, `haul_load` | caller prices accepted only as echoed aliases | source-verified |
| Availability predicate | `M/A/E` for sales; `availableToolsForState` hides livestock-only names | standard | source-verified |
| Handler | sale handlers in `markets-tool-sell-spot.ts`, `markets-specialty.ts`, `logistics.ts`, `market-channels.ts` | derive quote, grade and gates | source-verified |
| Engine mutation | `sellSpotLot`, `consumeInventoryQuantity`, `postLedgerEntry`, `applyReputationTermsToSettlement` | inventory out, cash in, once-keyed | source-verified |
| Scheduler/Night | contract collections (`settleDueCollections`), storage aging, co-stored risk | Night-only settlements | source-verified |
| Persisted state/invariants | lot grade/moisture/test weight; `elevator.settlements` ticket ids; `lastMarketGradeAgeOrdinal`; lien stamps | replay-guarded |
| Observation | `buildSalesObservationSlices` with quality haircuts and standing (`observe-views.ts:1248-1294`); marketing signals | bounded |
| Ledger/NAV | `crop_sales` cash, receivables, inventory removed | balanced |
| Repeat path | second lot / second season | ticket id per lot/day/order |

## Findings

- **CE-10 (Medium)** - 55% disease resistance is nearly cosmetic.
- **CE-11 (Medium)** - the -4% SKU premium rounds away on the 1-cent seed base and only survives in the flat-cost fallback.
- **CE-09 (Medium)** - `ip_corn` is not advertised in the corn_early crop guide.

## Verdict

**Partially functional.** The sale machinery is fully wired and state-derived; two of the entity's advertised seed traits (disease resistance and, in the normal purchase path, the seed discount) do not reliably reach realised cash.
