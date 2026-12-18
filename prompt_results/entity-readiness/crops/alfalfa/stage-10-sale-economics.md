# Stage 10 — Sale economics by quality grade

Verdict: **fully functional** (with a Low freight/shrink caveat). Evidence:
source-verified.

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `sell_forage`, `sell_spot`, `settle_elevator`, `sign_marketing_contract`, `sell_direct`. |
| Reachable | pass | inventory lot, lien/contract/quality gates; no caller-forged price. |
| Executed | pass | all outlets route through `settledLotPriceCents`. |
| Effective | pass | US No.2 (0.02) and sample (0.15) pay less than US No.1 (0). |
| Observable | pass | `get_elevator_matrix`, quotes, `cropSaleRedirectFor`, sale result data. |
| Settled/durable | pass | ledger cash/receivables post once; inventory consumed. |
| Repeatable | pass | sale paths are id-keyed and refuse replay. |

## Evidence matrix

| Claim | Source symbol / location | Class |
|---|---|---|
| Reference 15,000¢/t, specialty membership | `alfalfa.json#base_price`; `crops.ts#SPECIALTY_CROP_IDS`; `markets.ts#DEFAULT_PRICE_PROFILES.alfalfa.basePriceCents = 15_000` | committed-artifact + source-verified |
| `GRADE_DISCOUNTS` applied by every outlet | `market-sale-paths.ts#GRADE_DISCOUNTS = grade-discounts.ts#GRADE_DISCOUNTS`; `qualityAdjustedPriceCents`, `settledLotPriceCents`; consumed in `markets.ts#spotQuoteForLot`, `tools/registry/markets.ts#sellForageToolEntry` (807), `elevator.ts#buildSettlementTicket` | source-verified |
| Buyer cannot set price | `sellSpotLot` `priceIsStateDerived` gate (`markets.ts:1032-1039`); `sell_forage` ignores `IGNORED_SALE_PRICE_ARGS` and echoes in `ignoredArgs` (896-903); `settle_elevator` ignores price/basis/premium | source-verified |
| Spoilage reaches settled price | `sell_forage` `spoilageShare` from `lot.storageQuality.storageLossPct` → market price (803-823); `settledLotPriceCents` lot value cap | source-verified |
| Contract fallback 0.8 without signed buyer | `timing-curves.ts#CONTRACT_FALLBACK_FACTOR:1111`, `#contractSettlementMode:1102`, `CONTRACT_DISCOUNTED_CROPS` includes alfalfa; applied at `crop-completion-harvest.ts:955-966` | source-verified |
| Receivable/NAV settlement | `sellSpotLot` ledger posting; `marketing-contracts.ts#settleDueCollections`; `scoring.ts#scoreFarmRun` | source-verified |
| Hay unit routing | `marketing-channels.md#Unit-aware crop sale routing`; `market-sale-redirect.ts#cropSaleRedirectFor`; `sell_forage` requires product hay/silage | source-verified |
| Freight/shrink on forage outlet | `sell_forage` posts no freight/shrink (867-884); elevator path does | source-verified |

## Complete trace

- **Exposed/schema**: sale tools in `markets` domain, phase M/A/E; product
  alias normalization; caller price keys filtered from provider schema.
- **Reachable/executed**: `lienSaleGuard`, `contractReviewBlock`,
  `lotConsumptionBlock`, `forageLotSaleBlockReason` (wet bale) run before any
  cash move; `settledLotPriceCents` resolves grade and price.
- **Effective**: grade ladder changes payable cash; spoilage share and lot book
  value cap the price; no caller label upgrades a grade (`cropQualityRefusal`,
  `effectiveGradeForLot`).
- **Observable/recoverable**: refusal codes `WET_BALING_COMBUSTION_RISK`,
  `NO_SUCH_LOT`, `NON_BUSHEL_LOT`, `SALE_REQUIRES_LIEN_RELEASE`;
  `sell_forage` refusal returns `payableCents: 0` plus disposal.
- **Settlement/NAV**: single ledger posting per lot/quantity; inventory
  consumption; NAV reads cash + remaining inventory.
- **Repeatability**: replay with the same lot/quantity is refused by inventory
  short.
- **Findings**: AF-26-07 (Low, freight/shrink on the forage outlet only). The
  grade-mispricing defect AF-26-03 originates upstream but is paid here.
