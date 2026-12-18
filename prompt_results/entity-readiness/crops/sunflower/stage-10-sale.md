# Stage 10 — Sale economics by quality grade (`sunflower`)

Verdict: **fully functional** (static evidence). Persona seed 42 / realism_v1 / standard
opening / 365-day horizon. All claims source-verified.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| 25¢/lb spot settles as pounds × cents | `sunflower.json:64-68`; `markets.ts#sellSpotLot:1040` (`grossRevenueCents = round(paidQuantity × settlementPriceCents)`); `elevator.ts#buildSettlementTicket:962` documents per-lb multiplication | source-verified |
| Channels `spot_elevator`, co-op, `direct_csa`/food hub, oil_crush | `markets.json` (sunflower `unit_by_crop: lb`), `market-channels.ts`, `direct-channels.ts#channelSaleUnit` | source-verified |
| Specialty oil contract with own gates and price spread | `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS.sunflower_oil:843-871`; `markets-specialty.ts:1200-1388` | source-verified |
| `settledLotPriceCents` is authority at every outlet; caller price ignored | `market-sale-paths.ts#settledLotPriceCents:476`; callers in `markets-tool-sell-spot.ts:632`, `market-channels.ts:1204`, `markets-specialty.ts:1266`, `logistics.ts:1757`, `markets.ts:807` | source-verified |
| Buyer reputation/standing moves terms by published bands | `direct-channels.ts#directPremiumPct`, `#reputationPriceMultiplier`, `market-sale-paths.ts:624-638` | source-verified |
| Lower grade / wetter lot earns less | `market-sale-paths.ts#qualityAdjustedPriceCents:397`, `#gradeDiscountRate:379`; `GRADE_DISCOUNTS` | source-verified |
| IP premium per bushel divided by oilseed lb/bu (no bu confusion) | `markets-specialty.ts:1348-1359` (`ipPremiumCentsPerBu / oilseedLbPerBu`); `crop-quality.ts#oilseedLbPerBushel:2609` | source-verified |
| Freight, shrink, moisture dockage, liens, collections applied | `elevator.ts`, `crop-haul.ts`, `drying.ts`, `lender.ts#lienSaleGuard`, `lease-engine.ts#settleDueCropShare` | source-verified |
| Contract fallback 0.8× when unsigned (sunflower not strict) | `timing-curves.ts#CONTRACT_DISCOUNTED_CROPS:1059`, `#contractSaleMode:1082`, `#CONTRACT_FALLBACK_FACTOR:1111` | source-verified |

## Complete trace

- **Public tool / action + schema:** `sell_spot` (with `scheduleHaul: true`),
  `sell_product` (redirect to spot for grain), `sell_contract` / `market_channels`,
  `get_elevator_matrix`, `get_reputation`, `get_market_report`. Caller `priceCentsPerUnit`,
  `grade`, `passedSpec`, `ipPremium`, `discountCents` are echoed into `ignoredArgs`.
- **Registration / availability:** sale tools in `TOOL_REGISTRY` (market/specialty/logistics
  groups); require positive lot quantity, a buyer/channel, capacity standing and lien release.
- **Handler / engine mutation:** each outlet builds `settledLotPriceCents` from persisted lot
  truth (`lotQualityPricingInputs`) plus the market quote and counterparty standing, then
  computes `gross = quantity × price`, applies fees/shrink/freight/friction, decrements the exact
  lot, posts cash/crop-sales ledger entries and updates buyer standing/reputation.
- **Scheduler / Night caller:** market Close/Night mean-reverting quotes and reputation deltas;
  scheduled deliveries settle via `lease-engine`/`settleDueCropShare`; receivables post.
- **Persisted state / invariants:** lot quantity decremented once (idempotency/stamps),
  `receivables`, reputation, contract state; `lienSaleGuard` refuses pledged lots; invariants
  reconcile cash and prevent double sale.
- **Observation / alert:** `get_market_report`, `get_elevator_matrix`, `get_reputation`,
  `spotQuoteForLot` publish the same authoritative price the sale uses.
- **Ledger / NAV:** balanced cash/crop-sales/fees postings; NAV fold includes cash, receivables,
  inventory (`scoring.ts#scoreFarmRun`, `NAV_BUCKET_BASES`).
- **Exact source symbols:** as in matrix.

## Notes

- A 2,200 lb lot at 25¢/lb = 55,000¢/ac before grade/dockage (**source-verified arithmetic**).
  An accidental bushel conversion would materially misprice the crop; the source keeps pounds
  and bushels separate (`BUSHEL_WEIGHT_POUNDS` excludes sunflower; IP premium divided by 30).
- Specialty oil lot must pass approved SKU, isolation, cleanout, off-type and oil/FFA gates before
  earning the premium; off-type/commingled falls back to the commodity bid (`markets-specialty.ts`).
- Runtime not probed.
