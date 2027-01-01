# 6. Sale and profit

> **Remediation status (2026-12-31): fully functional.** The oversupply discount is enforced on `sell_product` and the buyer cap is a per-crop-year allowance (HNY-09); honey prices from the consumed lot and honours `lotId` (HNY-12); `priceCentsPerLb` is rejected and `idempotencyKey` accepted (HNY-13); a fixed-seed apiary-only driver and baseline artifact exist (HNY-01). The text below is the original 2026-12-28 audit snapshot.

**Stage verdict: partially functional** — `sell_product` is reachable on an apiary-only farm, honours
withdrawal/hold gates, buyer standing, channel capacity, grade and one-time balanced settlement, and
the honey lot persists through the year boundary. Three defects: the oversupply discount is never
applied and the buyer cap is per call (HNY-09), the grade is the worst across all honey inventory
(HNY-12), and honey price aliases can be silently ignored (HNY-13). Economic viability for an
apiary-only fixed seed is **not demonstrated** (HNY-01).

## Evidence matrix

| Gate | Public tool / action | Schema / registration | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `sell_product` | `markets.ts` order 52, domain `markets`, phase `M/A/E`; `product`/`product_id`, `quantity`/`qty`, `channel`, `schedulePickup`, `pickup_day`, `pickupYearIndex` all in schema | `markets.ts` invoke → `registry-livestock-sales.ts#sellLivestockProduct` (481) | removes lb from honey lots FIFO, may schedule a processor pickup, posts ledger, updates reputation | pickup due day handled by `livestock.ts` Night and `market-system.ts#settleDueProcessing` | `inventory`, `scheduled`, `ledger`, `extendedSystems.marketSalePaths` | return data incl. `revenueCents`, `priceCentsPerUnit`, `honeyGradeMultiplier`, `buyerStandingPremiumPct` | see ledger row | `sellLivestockProduct`, `settleDueProcessing`, `livestockSaleBookValueEntries` | source-verified |
| Reachable | apiary-only outlet | `availableToolsForState` (`registry.ts:1094-1135`): `sell_product` is in `LIVESTOCK_ONLY_TOOLS` but admitted when `hasDomain(state,'apiary')` | — | — | — | — | `manage_bees` description: "Honey sells through sell_product" | — | `active-domains.ts#activeDomains` (apiary when `state.apiary.length>0`) | source-verified |
| Executed | withdrawal / hold gate | — | `honeyTradeBlocked` (harvest:38) → `apiarySaleBlocked` (food-safety.ts:1060) | no state change on refusal | — | `honeyWithdrawalUntilTick`, `chemicalResidueViolation` | `HONEY_WITHDRAWAL_ACTIVE` / `HONEY_RESIDUE_VIOLATION` with `enablingTool`, retryable | none | `apiarySaleBlocked`, `honeyTradeBlocked` | source-verified |
| Executed | lot hold / food-safety gate | — | `lotFoodSafetyBlock(lots)` + `lotSettlementGuard` | no state change on refusal | — | `lotHoldUntilTick`, `residueTestResult` | specifc code + enabling tool | none | `lotHoldActive` (food-safety.ts:548) | source-verified |
| Executed | channel gate | `channel` in `spot`/`auction`/`processor`; auction requires nectar season 60-240 | `sellLivestockProduct` (641-680) | none | auction season from catalog | — | `VALIDATION_ERROR` with `allowedChannels` / season bounds | none | `sellLivestockProduct` | source-verified |
| Effective | grade and price | — | `honeyStateGrade` (238), `settledLotPriceCents` (market-sale-paths.ts:645) | price = min(lot value, grade-quoted 500 c/lb) then buyer-band premium | — | lot `grade`, `valueCents` | `honeyGradeMultiplier` | revenue | `honeyStateGrade`, `settledLotPriceCents`, `gradeMultiplier` | source-verified |
| Effective | buyer standing/cap | — | `honeyGate` (1200-1280) using `derivedApiaryBuyerStanding` + `buyerChannelGate` | refused above cap or suspended | — | `apiary[].buyerStanding`, `extendedSystems.marketSalePaths.counterpartyStanding` | `BUYER_CHANNEL_CAP` / `BUYER_SUSPENDED` | premium % per band | `buyerChannelGate`, `derivedApiaryBuyerStanding` | source-verified |
| Effective | oversupply | — | **not applied** in `sellLivestockProduct` (HNY-09); denominator only in `markets-specialty.ts:1541` | — | — | `honeyOversupplyDiscountCents` on lot | `honeyOversupplyDiscountCents` returned by harvest only | none | `honeyOversupplyDiscountForSale` | source-verified |
| Effective | residue test | — | `residueTestAcrossLots` | on failure posts fine once and reduces buyer standing by 10 | — | `extendedSystems.marketSalePaths.residueFinePosted` | `RESIDUE_REJECTED` with fine cents | debit `fines` / credit `cash` | `residueTestAcrossLots` | source-verified |
| Settled | ledger | — | `postLedgerEntry` + `livestockSaleBookValueEntries` (livestock-value.ts:369) | balanced: debit cash/receivables, credit inventory, margin to `livestock_sales`, shortfall to `losses` | — | ledger | — | cash + revenue; inventory − book; NAV at end | `livestockSaleBookValueEntries` | source-verified |
| Settled | processor channel | `channel:'processor'` | `processorPickupFromSale` | books receivable, due day default +14, scheduled item | `livestock.ts` Night pickup miss draw; `market-system.ts#settleDueProcessing` pays cash | `scheduled[]` | `PROCESSING-*` | debit `receivables` on sale; debit `cash` / credit `receivables` on due day | `processorPickupFromSale`, `settleProcessingItems` | source-verified |
| Durable | NAV / scoring | — | `computeNav` (`scoring.ts`), `scoreFarmRun` (1408) | n/a | — | `apiary` bucket = Σ `colony.valueCents`; `inventory`; `honeyGradeCents` adjustment; forced haircut 0.85 | — | `profitCents`, `terminal.total` | `navCore`, `scoreFarmRun` | source-verified |
| Durable | invariants | — | `assertApiaryContracts` (invariants-livestock.ts:761), `assertApiaryDepth` | checked at every state assert | — | contract ids unique, live colonies for accepted, settlement re-derived | — | — | `assertApiaryContracts` | source-verified |
| Repeatable | second cycle | — | second `harvest` on a later day → second `sell_product` | `lastHoneyHarvest*` gates only the day; lots are independent | — | fresh lot id `HNY-...` | — | each sale reconciled once | `harvestApiaryHoney`, `sellLivestockProduct` | source-verified |

## Trace detail

- **Channel parity**: the same `honeyGate`, lot hold, residue test and withdrawal block run for
  `spot`, `auction` and `processor`. `auction` only adds the nectar-season check (days 60-240); it has
  no separate fee or price, so `auction` is `spot` plus a calendar check.
- **Buyer standing**: `derivedApiaryBuyerStanding` (specialty-contracts.ts:137) computes score/band
  from delivered contracts, missed contracts, residue violations and forced-treatment seam penalties.
  The sale takes the worse of the persisted per-colony bands and the derived band, so a caller
  cannot upgrade it. `buyerChannelGate` caps one sale at 100/500/2000 lb (watch/reliable/preferred).
- **Channel capacity is per call** (HNY-09): no cumulative counter exists, so a lot larger than the
  cap can be split across repeated `sell_product` calls at the full price; the oversized back half
  never takes `HONEY_OVERSUPPLY_DISCOUNT_SHARE` (0.25) or carryover.
- **Oversupply**: `resolveHoneyOversupply` is called by `harvestApiaryHoney` and
  `honeyStorageEconomics` (registry-apiary-upkeep.ts:294); the lot carries
  `honeyOversupplyDiscountCents`, but only `settle_specialty_contract`
  (`markets-specialty.ts:1541`) subtracts `honeyOversupplyDiscountForSale`.
- **Grade selection** (HNY-12): `settledLotGrade = worstGrade(all honey lots)`;
  `productGrade = worstGrade([settledLotGrade, apiaryHoneyGrade])`. `lotId`/`inventoryLotId` are
  in `ignoredCallerArgs`; the sale consumes inventory in array order.
- **Caller price**: `PRODUCT_PRICE_ARGS` rejects `price`/`priceCents`/`unitPriceCents`/etc. with
  `INVALID_SALE`; `priceCentsPerLb` is not in that set and is silently ignored (HNY-13).
- **NAV durability**: `apiary` bucket sums colony `valueCents` (population-share × health × hive
  value + syrup value), `inventory` sums honey lot value, `honeyGradeCents` adjusts grade, and the
  forced-liquidation basis applies a 0.85 haircut (`FORCED_LIQUIDATION_HAIRCUTS). The apiary system
  and scoring are both deterministic on persisted state, so values survive year boundaries.

## Economic reconciliation (source-derived bounds, not a probe)

Frame: seed not executed; `realism_v1`; standard opening; 365 days (1,460 ticks).

- Establishment: up to `max_colonies` 30 × 25,000 c = 750,000 c; immediate NAV mark is 80% health
  (600,000 c) and recovers toward 100% as health rises.
- Honey: catalog nectar flow 0.08 kg/day at 20,000 population ≈ 0.16 kg/day at 100% health; the
  calibrated band is 55–75 lb/hive/year (1,650–2,250 lb total), worth 825,000–1,125,000 c at the
  500 c/lb grade-A quote.
- Costs: winter ration 27.2 kg/hive (≈3,264 c for 30 hives at 120 c/kg) if the honey is harvested;
  Varroa treatment 800 c/hive; water haul 8 c/hive/day (≈2,920 c/hive/year); extraction labour
  8 h per 200 kg at the loaded owner rate; split 6,000 c; requeen 4,500 c; 25–35% calibrated
  winter loss (or a year-end hive sale at `sell_hive` to realise the hive value before loss).
- The only committed apiary driver (`apiary_season_loop`) is `inspect`-only, so there is no
  committed fixed-seed margin and no argument that this persona is profitable. Both directions
  are plausible from the constants, so the economic result is **not verifiable** without a probe.

## Status

- Exposed: **yes**.
- Reachable: **yes** (apiary-only admission of `sell_product`).
- Executed: **yes**.
- Effective: **partial** (HNY-09 oversupply; HNY-12 grade; HNY-13 price alias).
- Observable/recoverable: **yes** (holding/withdrawal codes name the enabling tool; grade and
  standing readouts).
- Settled/durable: **yes** (balanced postings; NAV includes apiary and inventory; year boundary).
- Repeatable: **yes** for a second harvest/sale cycle; no full fixed-seed run was probed.
- Evidence class: `source-verified` (plus source-derived arithmetic); no runtime probe.

