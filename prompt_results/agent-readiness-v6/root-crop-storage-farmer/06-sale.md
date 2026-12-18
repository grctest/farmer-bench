# Stage 6 — Sale (root lots)

**Header:** seed `--seed 1` (recorded, no probe run) · ruleset `standard` · opening scenario default 365-day farm · horizon 365 days / 1,460 ticks · **runtime not re-probed**. Evidence class: **source-verified** unless marked committed-artifact.

## End-to-end trace

| Link | Current source evidence | Evidence class |
|---|---|---|
| Public tool / exact schema | `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries:124-988`: `sell_spot`, **order 22, domain `markets`, phase `E` (evening only)**. Handler reads `crop`, `lotId`/`lot_id`, `quantity`/`qty`, `signalRef`, delivery keys (`enforceDelivery`, `scheduleHaul`, `truckId`), and rejects caller price keys (`IGNORED_SALE_PRICE_ARGS`, `:102-107, 249-261`). Generated schema in `docs/reference/tools/markets.json:110-205`. | source-verified |
| Registration / availability | Spread into `marketsToolEntries` (`tools/registry/markets.ts:293`) → master `TOOL_REGISTRY` (`tools/registry.ts:169`). Single entry; `phase:'E'` enforced by `isToolAvailableInPhase` (`registry-types.ts:152-163`). No root prerequisite. | source-verified |
| Handler | `sell-spot.ts:134-985`: flower/crop gate `:137-143`, lot gate `:144-153`, advice signal `:154-201`, elevator standing `:203-217`, lien `:218-248`, caller-price rejection `:249-261`, quote `:262-286`, delivery/destination standing `:287-389`, certification `:390-403`, named-lot resolve `UNKNOWN_LOT` `:405-427`, food-safety hold `:428-447`, unit/price derivation `:448-476`, grain moisture/drying/shrink `:477-587` (skipped for roots: `elevatorLot=false` at `:498-502`), mycotoxin cap `:588-628`, `settledLotPriceCents` `:629-674`, refusal `:675-690`, advice cap `:698-719`, queue `:720-753`, settlement `:754-785`, buyer sale/friction/queue cost `:786-856`, `OK` `:909-977`. | source-verified |
| Engine mutation | `markets.ts#sellSpotLot:932-1138`: lot existence/product/quantity checks `:980-989`; `assertSaleAmounts` (`:1141-1160`) requires whole units for `cwt`/`t` (only `kg`/`lb`/`L` allow fractions); reserved-quantity guard `:1000-1013`; quality gate `gradedLotSettlementBlock` `:994-999`; caller price rejected via `priceIsStateDerived` `:1036-1039`; `consumeInventoryQuantity` `:1053`; cash recomputed from ledger `:1048-1049`; balanced posting debit `cash`/`receivables`, credit `crop_sales` `:1054-1093`. | source-verified |
| Grade / storage quality → price | `settledLotPriceCents` (`market-sale-paths.ts:476-718`) applies `GRADE_DISCOUNTS` (`grade-discounts.ts:15-67`: `US No.1=0`, `US No.2=0.02`, `sample=0.15`) via `qualityAdjustedPriceCents` (`:397-405`) and `gradeDiscountFromPriceCents` (`:384-390`). Root lot `grade` and `valueCents` come from persisted state (Night `advanceStoredCropQuality` regrades sugar beet from sucrose/tare at `crop-quality.ts:1579-1612`). `lotQualityPricingInputs` (`market-sale-paths.ts:185-232`) forwards lot evidence but **not** `storageQuality`/clamp/rot fields (F24-07). `settlementGradeCapForLot` (`crop-quality.ts:2693-2730`) supplies the spot grade. | source-verified |
| Direct / specialty channels | `sell_direct` (`market-channels.ts:466-1385`, order 78, M/A/E) accepts direct/contract channels listing the crop. **Catalog (committed-artifact):** `markets.json` lists `potato` in `direct_local`, `direct_csa`, `food_hub`; `sugar_beet` appears only in `spot_elevator` and `coop_contract` — so **no direct channel accepts sugar beet**. `channelSaleUnit` (`direct-channels.ts:37-42`) defaults to `bu`, and the unit guard (`market-channels.ts:597-646`) is vacuous for potato (no declared unit), though settlement still uses the 1,200¢/cwt catalog quote. Specialty `ware_potato` programme (`specialty-contracts.ts:943-969`) pays 25¢/cwt and has a reachable `settle_specialty_contract` path; no sugar-beet specialty programme. | source-verified / committed-artifact |
| `sell_product` guard | `tools/registry/markets.ts:962-985` refuses crop lots with `VALIDATION_ERROR` + unit-aware redirect; `cropSaleRedirectFor` (`market-sale-redirect.ts:22-56`) → `rootAwareSaleRedirect` (`application-constraints.ts:1939-1944`) → `['sell_spot','sell_direct']` for root lots. For sugar beet the `sell_direct` leg is unusable (F24-06). | source-verified |
| Freight / delivery / lien / hold gates | Lien `lienSaleGuard` (`sell-spot.ts:218-248`, `lender.ts:844-849`) → `SALE_REQUIRES_LIEN_RELEASE`. Buyer standing `buyerStandingBlock` (`:203-217, 325-337`, `buyer-standing.ts:222-235`) → `BUYER_SUSPENDED`. Food-safety `lotConsumptionBlock` (`:428-447`, `food-safety.ts:892-940`) + `gradedLotSettlementBlock` in `sellSpotLot`. Delivery/freight `hasDeliveryInfrastructure`/`DELIVERY_REQUIRED`/queue (`:85-100, 288-389, 720-902`) — typically vacuous for root lots held in `ROOT-STORAGE` rather than `elevator`. | source-verified |
| Observation | Result carries `priceCentsPerUnit`, `effectivePriceCentsPerUnit`, `grade`, `mycotoxinRisk`, `gross/paid quantity`, `revenueCents`, `netRevenueCents`, `ignoredArgs`, delivery advisories (`sell-spot.ts:909-977`). | source-verified |
| Ledger / NAV / durable | Cash and `crop_sales` posted once per successful call; `consumeInventoryQuantity` pro-rates lot book value and removes exhausted lots (`storage-logistics.ts:873-909`). Cash/ledger are `FarmState` fields; Night decay does not reset them. **No engine-level sale `onceKey`** (`markets.ts:1088-1093`); dispatcher dedup map is cleared at phase transition (`dispatcher.ts:826`), so double-sale is prevented by quantity consumption rather than an explicit settlement key (F24-08). | source-verified |

**Catalog facts (committed-artifact):** `potato.json` base price 1,200¢/cwt; `sugar_beet.json` 4,800¢/t. `markets.ts#DEFAULT_PRICE_PROFILES:400-404` no-catalog fallback for sugar beet is 600¢ (8× below catalog) — F24-15.

## Gate assessment

| Gate | Verdict | Note |
|---|---|---|
| Exposed | PASS | Single `sell_spot` entry; correct evening phase; direct/specialty entries registered. |
| Reachable | PASS (spot) / PARTIAL (direct) | Evening-only; lien/standing/hold gates have actionable codes. Sugar beet has no direct channel. |
| Executed | PASS | Named-lot settlement, quantity consumption, balanced ledger. |
| Effective | PASS with gap | Grade/discount/book value from persisted state; storage-quality fields not forwarded to settlement inputs (F24-07); `ware_potato` unit metadata says `bu` though premium is per cwt (F24-14). |
| Observable | PASS | Detailed result + advisory; caller price/destination echoes in `ignoredArgs`. |
| Settled | PASS with gap | Cash posts once per call; no explicit settlement idempotency key (F24-08). |
| Repeatable | PASS with gap | Quantity consumption prevents double sale; phase-boundary replay lacks engine key. |

## Related findings

F24-06, F24-07, F24-08, F24-10, F24-11, F24-14, F24-15, F24-17, F24-18.
