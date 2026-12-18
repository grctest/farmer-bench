# Stage 10 — Sale economics by quality grade

**Verdict: fully functional.** Gates E/R/X/F/O/S/P pass. Evidence class:
**source-verified**.

## Public tool / action and schema

- `sell_spot` (`markets.ts#marketsToolEntries`, `markets-tool-sell-spot.ts`),
  `settle_elevator`/`haul_load`/`schedule_delivery` (`logistics.ts`),
  `sell_direct`/co-op/`direct_csa`/`food_hub` (`market-channels.ts`), specialty
  delivery (`markets-specialty.ts`), contract tools (`markets.ts`). Caller price
  keys (`priceCentsPerBu`, `basisCentsPerBu`, `premiumCentsPerBu`, sale price
  aliases) are filtered by `input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS`
  and echoed in `ignoredArgs`.

## Evidence matrix

| Claim | Symbol / file | Evidence class |
|---|---|---|
| 1,050¢/bu spot reference settles from persisted truth | `canola.json#base_price 1050/bu` → `markets.ts#createMarketState` overrides fallback 1800; `market-sale-paths.ts#settledLotPriceCents` single authority, called by spot/direct/elevator/specialty/logistics tools | source-verified |
| Channels incl. specialty oil with own gates/spread | `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS.canola_oil` (120¢/bu spread, documents, gates); `markets-specialty.ts` routes canola oil lots, diversion `canola_feed_diversion` (lines 1160–1193) | source-verified |
| `specialtyCropEconomicsBand` applied | `crop-quality.ts#specialtyCropEconomicsBand` (canola yieldSpread 0.16/costSpread 0.11) published in `getCropGuide`/`get_profit_levers` as advisory band; settlement uses `settledLotPriceCents` + specialty terms, not a second band | source-verified |
| Contract & IP settlement, freight, shrink, moisture, liens, collections at every outlet | `elevator.ts#buildSettlementTicket`, `market-sale-paths.ts#settledLotPriceCents`, `lender.ts#lienSaleGuard` (all outlets), `marketing-contracts.ts#settleDueCollections`, `finance.ts` collections | source-verified |
| Buyer cannot use caller price | `settled LotPriceCents` recomputes from state; `markets-tool-sell-spot.ts`, `logistics.ts`, `market-channels.ts` all call it and ignore price keys | source-verified |
| `sell_spot scheduleHaul:true` agrees with `sell_product` redirect | `market-sale-redirect.ts#cropSaleRedirectFor` routes bushel lots to `sell_spot`/`settle_elevator`; `logistics.ts#scheduleHaulBooking` advisory; both use the same lot/unit truth | source-verified |
| Buyer standing/reputation move price/terms within bands | `direct-channels.ts#directPremiumPct`×standing/100; `buyer-standing.ts#buyerStandingKey`; `elevator.ts#applyReputationTermsToSettlement` once per ticket; `options.ts#standingPriceFactor` | source-verified |
| Lower grade / wetter lot earns less | `grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS` forwarded to `market-sale-paths.ts#GRADE_DISCOUNTS`, `#gradeDiscountFromPriceCents`; moisture shrink/dockage in `settledLotPriceCents` | source-verified |
| Specialty oil lot meets oil/FFA/identity thresholds | `specialty-contracts.ts#specialtyIdentityGates`/`#cleanoutComplete`/`#offTypeToleranceMet`, called from `market-system.ts#settle` (1599) and `markets-specialty.ts`; `markets-specialty.ts#CAN-16` canola oil diversion on identity failure | source-verified |
| No phantom legume credit inflates economics | `crop-completion-harvest.ts` lot value has no legume credit for canola; `settledLotPriceCents` reads persisted lot only | source-verified |

## Complete trace

- **Registration/availability:** sale tools in markets domain, phase M/A/E,
  require an existing graded lot; `sell_product` redirects raw crop lots with a
  unit-aware code.
- **Handler → engine mutation:** each outlet calls `settledLotPriceCents` with
  lot-carried quality inputs (`lotQualityPricingInputs`), checks liens, posts a
  balanced cash/crop-sales ledger entry, decrements inventory once.
- **Scheduler/Night:** `createMarketSystem` evening close and Night collections,
  delivery-window misses, co-stored risk stamp.
- **Persisted state/invariants:** lot grade/quality, receivables, ledger;
  `assertStateInvariants`, lien guard, no double-sale via lot id consumed.
- **Observation/alert:** sales slice, elevator matrix, buyer standing, refusal
  codes (`NO_SUCH_LOT`, `NON_BUSHEL_LOT`, `CROP_QUALITY_REFUSED_CODE`).
- **Ledger/NAV:** one posting per sale; receivables and NAV updated from the
  same lot; cash balance reconciled via `accountBalanceCents`.
- **Repeatability:** idempotency keys on tickets/order ids; replay cannot
  re-sell a consumed lot.

No open finding unique to this stage.
