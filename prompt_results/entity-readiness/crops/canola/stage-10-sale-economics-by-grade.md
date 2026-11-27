# Stage 10 — Sale economics by quality grade

Checks that canola's 1,050¢/bu spot settles from persisted truth across every outlet, that buyer standing/grade/wetness move cash, and that a specialty oil contract exists.

## Persona question

Does a graded canola lot earn the right cash in every channel, can a caller forge a price, and is a specialty-oil premium reachable?

## Evidence matrix

| Material claim | Class | Source symbol(s) | Status |
|---|---|---|---|
| 1,050¢/bu spot reference and canola in `spot_elevator` | source-verified | `canola.json:64-68`; `markets.json:8-24` (canola :16) | Pass |
| `settledLotPriceCents` applied by every outlet; caller price ignored | source-verified | `market-sale-paths.ts#settledLotPriceCents:108-182`; callers `markets.ts:623`, `market-channels.ts:665`, `markets-specialty.ts:1041`, `logistics.ts:1201`, `lease-engine.ts:130`, `animal-enterprises.ts:768` | Pass |
| Buyer cannot use caller-supplied price | source-verified | `markets-tool-sell-spot.ts:142-151` engine quote, `:397-432` settled pricing; `settledLotPriceCents:103-106` comment + min(lot, quote) :162-173 | Pass |
| `sell_spot` with `scheduleHaul:true` and `sell_product` redirect agree | source-verified | `markets-tool-sell-spot.ts:222-265`; `market-sale-redirect.ts#cropSaleRedirectFor:20` returns `['sell_spot','settle_elevator']` for bu-only canola lots | Pass |
| Buyer standing/reputation moves price/terms by published bands | source-verified | `reputation.ts#reputationPriceMultiplier`; `settledLotPriceCents:122-135`; `buyer-standing.ts`; `direct-channels.ts` standing deltas | Pass |
| Lower grade / wetter lot earns less cash | source-verified | `GRADE_DISCOUNTS:22-37`; `qualityAdjustedPriceCents:61`; `mycotoxinRiskIndex` → sample grade (`markets-tool-sell-spot.ts:381-393`); elevator moisture gate | Pass |
| Specialty oil contract with own gates and price spread | source-verified | `SPECIALTY_PROGRAMME_TERMS:584-693` has no canola entry; `specialtyProgrammePremiumCentsPerBu:709`, `specialtyIdentityGates:760`, `market-system.ts:1006-1031` gate by programme id | **Fail (CAN-02)** |
| Channels `coop_contract`, `direct_csa`, `food_hub` available for canola | source-verified | `markets.json:31-101` crop lists exclude canola; `market-channels.ts:351-362` rejects unsupported crop | **Fail (CAN-10)** |
| No phantom legume credit inflates canola economics | source-verified | +2% rotation quality still enters `settledValueFactor` (`crop-completion.ts:1138-1147`) after soybean/alfalfa/cover | **Fail (CAN-01)** |
| Oil/free-fatty-acid or IP identity thresholds for specialty oil | source-verified | `specialtyIdentityGates` generic (off-type, isolation, cleanout) but no canola programme terms to bind | Partial (CAN-02) |

## Full trace

- **Public tool/action + schema:** `sell_spot` (keys `crop`, `quantity`, `lotId`, `scheduleHaul`, `destination`, `price` is ignored), `sell_direct`, `sell_product` (crop returns redirect), `sign_contract`/`settle_contract`, `get_specialty_programmes`, `get_market_report`, `sample_lot`, `release_lien`.
- **Registration/availability:** `markets.ts`, `markets-tool-sell-spot.ts:82`, `market-channels.ts`, `markets-specialty.ts`; `TOOL_BY_NAME` duplicate guard; sale gates applied per outlet.
- **Handler:** `sellSpotLot` (`engine/markets.ts`) settles the explicitly graded lot; `market-system.ts#saleGate` enforces lien, buyer standing, identity, finished-good and severe-moisture gates at Night close and limit-order fill (`:985-1094`).
- **Engine mutation:** `sellSpotLot` decrements the lot, pays `effectivePrice` from settled pricing, posts ledger; `recordBuyerSale` updates standing; friction posts spread/fee/slippage (`markets-tool-sell-spot.ts:503-518`).
- **Scheduler/Night caller:** `market-system.ts#createMarketSystem` runs each tick for limit orders, contracts, collections and storage; finance Night posts receivables/cash.
- **Persisted state + invariants:** `state.inventory` lot decremented once; `state.ledger` balanced (`ledger.ts#postLedgerEntry:132`, `#assertLedgerBalanced`); `state.market.prices`; buyer standing; `assertStateInvariants` money integer guards (`core/money.ts#assertNonNegativeInteger`).
- **Observation/alert:** `get_market_report`, `get_observation` postings, sale rejection codes `ELEVATOR_REJECTED` with `enablingTool:'manage_storage', action:'dry_batch'`, `IDENTITY_GATES_FAILED`, `SALE_REQUIRES_LIEN_RELEASE`.
- **Ledger/NAV settlement:** `settledLotPriceCents` caps payable at graded market quote; `scoreFarmRun:813` counts cash/inventory/receivables; receivables settle via `marketing-contracts.ts#settleDueCollections`.
- **Exact symbols:** `market-sale-paths.ts:22,61,108`; `markets-tool-sell-spot.ts:142,222,304,381,397`; `market-sale-redirect.ts:20`; `market-system.ts:985,1006,1061`; `specialty-contracts.ts:584,709,760`; `markets.json:8-101`; `scoring.ts:813`.
- **Evidence class:** source-verified; no dispatcher probe.

## Seven gates

| Gate | Verdict | Why |
|---|---|---|
| Exposed | Pass | Sale tools and specialty-programme reads registered. |
| Reachable | Pass | Spot sale reachable after harvest/delivery. |
| Executed | Pass | Limits/contracts/Night fill through real handlers. |
| Effective | **Fail** | Specialty oil unreachable, canola locked to spot, phantom +2% credit reaches price. |
| Observable/recoverable | Pass | Specific gate codes and enabling tools; standing/grades published. |
| Settled/durable | Pass | Cash/receivables/inventory post once and survive ticks. |
| Repeatable/economical | Partial | Repeat sales work; canola-specific economics incomplete. |

## Stage verdict

- Technical support: **Partial** — settlement trust boundary is strong; channel/programme coverage is not.
- Economic viability: **Not verifiable** — source-only; no canola grade-by-grade cash counterfactual.
