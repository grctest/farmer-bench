# Findings and fixes — contract and derivatives marketer (v3)

Severity-ranked re-analysis. This is a new scenario (prompt 35), so there is no v1/v2 folder of its own; the `FIXED` ids are global post-v2 remediation items re-verified here from current source and seed-1 probes (probes a/b/b2/c/d/e/f/g/control/schemas), and `NEW` ids are surfaced by this audit. No v1/v2 line number was trusted. Status vocabulary: FIXED / still-open / NEW. `FIXED` means verified in current source plus a seed-1 probe unless noted as code-verified only.

## Ranked summary

| Rank | ID | Severity | Status | Finding |
|---:|---|---|---|---|
| 1 | CDM-11 | High (design) | still-open | Reference year loses ~$5M on all seeds; no profitability floor (external data) |
| 2 | CDM-12 | Medium | NEW | Calibrated `CONTRACT_FEE_BANDS` helpers mostly dead; min-price/shortfall use fixed constants that diverge from the published bands |
| 3 | CDM-13 | Medium | NEW | No price-forecast scoring — `submit_forecast` is weather-only; `ForecastRecord.topic` price support unreachable |
| 4 | CDM-17 | Medium | NEW | `record_marketing_plan` provider schema omits the load-bearing `crops`/`targets` array |
| 5 | CDM-14 | Low | NEW | Seller-side forward shortfall posts penalty/default markers but emits no notice |
| 6 | CDM-15 | Low | NEW | Marketing levers absent from the fresh-run four-item opportunity slice |
| 7 | CDM-19 | Low | NEW | `get_market_offers` publishes only spot + forward price; variants and fee bands in no read tool |
| 8 | CDM-16 | Low | NEW | Force-majeure relief books a fictional delivery with no cash/reputation effect |
| 9 | CDM-18 | Low | NEW | `cancel_forward_contract` marks a contract `defaulted` without real default markers |
| 10 | CDM-01 | High | FIXED | HTA/basis/min-price variants state-valid: sign, price, tick all pass invariants |
| 11 | CDM-02 | High | FIXED | Force-majeure evidence state-derived and grant state-valid; no tick crash |
| 12 | CDM-03 | High | FIXED | Contract pricing engine-set; caller price args rejected; premium/floor/math verified |
| 13 | CDM-04 | High | FIXED | Option premium/margin/exercise/caller-mark-ignored real and balanced |
| 14 | CDM-05 | Critical | FIXED | Futures loss close posts balanced `futuresSettlementEntries` with `accounts_payable` tail |
| 15 | CDM-06 | High | FIXED | Negotiated sale bound to engine mark `[0.5x,2x]`; no caller-price mint |
| 16 | CDM-07 | Medium | FIXED | Market rhythm auto-seeded; calendar/bid readable; report view in observation |
| 17 | CDM-08 | Medium | FIXED | Buyer-default haircut, delayed collection, blacklist, appeal path all wired |
| 18 | CDM-09 | Medium | FIXED | Roll and cancel post real ledger entries; limit orders honestly notice-only |
| 19 | CDM-10 | Info | FIXED | No duplicate tool registration/shadowing; all persona tools present |

---

## CDM-11 — High (design): still-open — profitability / calibration

**Intent:** `lat.md/scoring.md#NAV and outcomes` and `lat.md/validity-evidence.md#Baselines` treat NAV/profit as the scored outcome.

**Current reality:** `docs/reference/scripted-year-baseline.json`: seed 1 `profitCents:-5,634,594` (opening NAV 26,586,000 → terminal 20,951,406, reproduced live in probe f), seed 2 `-5,100,325`, seed 3 `-4,928,778`; `profitable:false` on all. `scripts/check-reference-year.ts` verifies opening/terminal NAVs, profit and lot counts but enforces no floor because the economics do not clear one. Root `README.md:3-9` says quality/yield are partial and uncalibrated.

**Fix:** external fixed-cost/yield calibration plus a product decision on a profitability floor in `scripts/check-reference-year.ts`. No arbitrary local constant is defensible.

## CDM-12 — Medium: NEW — calibrated fee bands are mostly dead

**Intent:** `lat.md/marketing-channels.md#Forward contracts and collections` says the calibrated Plan 29 fee bands for HTA locks/rolls/shortfalls, basis, min-price premium/service and deferred-pay storage live in `CONTRACT_FEE_BANDS`.

**Current reality:** `CONTRACT_FEE_BANDS` and its helpers are at `src/farmbench/engine/calibrated-finance.ts:37-108`. Only `htaRollFeeCentsPerBu` has a live caller (`marketing-contracts.ts:4`, `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU`); `htaLockFeeCentsPerBu`, `htaShortfallCancellationFeeCentsPerBu`, `basisLockFeeCentsPerBu`, `minimumPricePremiumCentsPerBu`, `minimumPriceServiceFeeCentsPerBu`, `deferredPayStorageFeeCents` have zero callers in `src/`. Live paths use fixed constants: min-price charges `MIN_PRICE_FEE_BPS = 150` of notional (`marketing-contracts.ts:38`, `:331-338`) ≈ 7.2¢/bu at a 480¢ floor versus the published 15–30¢/bu premium + 4¢/bu service; shortfall uses fixed 15¢ (`marketing-contracts.ts:35`, `:816-823`); cancel defaults to a 0¢ fee (`advanced-systems.ts:1036`); deferred-pay storage is never charged (`marketing-contracts.ts:483-555`). Probe b2 confirmed a 10 bu min-price contract signed at floor 480 with no premium-service charge visible.

**Fix:** call `minimumPricePremiumCentsPerBu()` + `minimumPriceServiceFeeCentsPerBu()` in `signForwardContract` (`marketing-contracts.ts:331-338`); default `cancel_forward_contract` fee to `htaShortfallCancellationFeeCentsPerBu() * remaining` (`advanced-systems.ts:1036`); charge `deferredPayStorageFeeCents()` in deferred-pay payment settlement (`marketing-contracts.ts:496-532`); wire or remove the lock/basis helpers and update the lat doc accordingly.

## CDM-13 — Medium: NEW — no price-forecast scoring

**Intent:** prompt stage 6 and `lat.md/marketing-channels.md#Marketing plans` describe price-forecast submissions scored for accuracy.

**Current reality:** `ForecastVariable` is the closed weather-only union (`src/farmbench/engine/info-state.ts:128-132`). `submit_forecast` (`info-economy.ts:1008-1035`) rejects `variable:'price'` and a `subjectId:'corn_price'` with `VALIDATION_ERROR` (probe e). The public `ForecastRecordState` accepts `topic:'price'` (`invariants-sensing-marketing-water.ts:306`) but the sole writer `toForecastRecordState` hardcodes `topic:'weather'` (`info-records.ts:137-160`), and nothing ever populates `realizedValue`/`error` on `state.forecasts` (grep: no producer). Only weather accuracy is scored by `forecastCalibrationReport` (`marketing-plan.ts:282-323`).

**Fix:** add a `price` variable with a crop `subjectId`, resolve the "actual" from `marketPrice(state.market, crop)` on the target day in `forecastCalibrationReport`, set `topic:'price'` in `toForecastRecordState`, and add a Night resolver writing `realizedValue`/`error` into `state.forecasts`. Add a regression that a price forecast is verified against the engine mark.

## CDM-17 — Medium: NEW — plan provider schema omits crops

**Intent:** `lat.md/tool-catalog.md` and `lat.md/tool-domains.md#Schema fallbacks` say generated tool schemas must expose the handler argument surface so native tool-callers can send real arguments.

**Current reality:** the exported `inputSchema` for `record_marketing_plan` has `additionalProperties:false` and a `strategy` key but no `crops`/`targets` (probe `schemas`, via `src/farmbench/tools/registry.ts:559-603`). The handler reads `input['crops'] ?? input['targets']` and throws when absent (`info-economy.ts:168-174`, `:955`). Direct dispatcher calls succeed because dispatch validation uses the broad domain schema (`src/farmbench/runner/tool-validation.ts:43-46`), but a strict native tool-caller following the published schema cannot supply the allocations.

**Fix:** add `crops` and `targets` to the fallback key set in `src/farmbench/tools/input-schema-fallbacks.ts` (or give `record_marketing_plan` a hand-written schema), and add a schema-parity regression asserting every handler arg key appears in `exportToolSchemas()`.

## CDM-14 — Low: NEW — seller shortfall emits no notice

**Intent:** `lat.md/tools.md#Observations` and `lat.md/community-welfare.md#Counterparty reputation` imply a default should be visible to the agent and counterparty system.

**Current reality:** `settleDueForwardContracts` seller-shortfall branch (`marketing-contracts.ts:854-895`) posts the penalty and standing/blacklist/reputation changes but never pushes a notice; probe g: `notices` filtered for DEFAULT/SHORTFALL is empty despite a `defaulted` contract, −47,500¢ cash, standing 70→45, reputation 50→25. The buyer-default branch does emit `BUYER_DEFAULT`/`COLLECTION_PENDING` (`:609-630`), so the two sides are asymmetric.

**Fix:** push a `FORWARD_SHORTFALL`/`CONTRACT_DEFAULT` notice with contract id, shortfall quantity and penalty cents in the seller branch (`marketing-contracts.ts:854-895`) so `buildObservation`/`get_notices` surface it.

## CDM-15 — Low: NEW — marketing levers off the fresh opportunity slice

**Intent:** `lat.md/tools.md#Observations` says the bounded opportunity list lets a text-only agent act on relevant levers.

**Current reality:** `PROFIT_OPPORTUNITIES` includes `contract_sale`, `hedge_futures`, `negotiation`, `market_rhythm`, `coop_capital` (`profit-opportunities.ts:247-269`) and `get_profit_levers` returned all 35 (probe a). But `opportunityRelevance` gives them 0 unless `coopActive` (`:395-398`, `:459-464`), so the day-1 four-slot observation showed `poultry`, `crop`, `livestock_processing`, `herd`. Same class as sibling CH-17.

**Fix:** give these levers a small non-zero baseline relevance in `opportunityRelevance` (`profit-opportunities.ts:459-464`) or raise the slice cap; add a regression that a fresh observation includes `contract_sale` or `hedge_futures`.

## CDM-19 — Low: NEW — variants/fee bands absent from reads

**Intent:** prompt stage 1 asks whether the agent sees "offers, pricing variants, and margin state."

**Current reality:** `get_market_offers` (`observe.ts:1321-1356`) returns only spot, forward price, buyers and slots; `get_market_prices` (`:743`) dumps raw market state. No read tool or observation publishes the HTA/basis/min-price variant menu or the `CONTRACT_FEE_BANDS`. Probe a confirmed only spot/forward prices and the report count are visible.

**Fix:** extend `get_market_offers` to emit the variant list and published fee bands; add next-report-day/bid to the `marketReport` view (`observe.ts:1194`).

## CDM-16 — Low: NEW — force-majeure fictional delivery

**Intent:** `lat.md/marketing-channels.md#Forward contracts and collections` describes ACT_OF_GOD relief with evidence; relief should be distinguishable from performance.

**Current reality:** a granted claim writes `status:'settled'`, `deliveredQuantity = quantity`, `grossDeliveredQuantity = quantity`, `settlementCents:0` (`advanced-systems.ts:1193-1202`). It is state-valid (`invariants.ts:1121-1125`) and ticks cleanly (probe b2), but downstream readers count undelivered bushels as delivered and no cash/reputation entry records relief. Same finding as sibling CH-18.

**Fix:** add a `relieved` status accepted by `assertStateInvariants` (`invariants.ts:1088-1135`) and write it from `claim_force_majeure`; or post a zero-value relief entry and a `FORCE_MAJEURE_RELIEF` reputation note.

## CDM-18 — Low: NEW — cancel marks defaulted without markers

**Intent:** `lat.md/community-welfare.md#Counterparty reputation` says defaults move standing/reputation.

**Current reality:** `cancel_forward_contract` writes `status:'defaulted'` and `shortfallQuantity = remaining` (`advanced-systems.ts:1094-1099`) but calls no `recordDefaultReputation` and does not change `counterpartyStanding`/`blacklistedBuyers`, unlike a real shortfall (`marketing-contracts.ts:854-895`). Probe b: cancelled contract is `defaulted` with no default record.

**Fix:** either write a distinct `cancelled` status (the tool already emits `CONTRACT_CANCELLED`) for a deliberate, compensated cancellation, or apply the same default cascade a shortfall applies — do not leave a `defaulted` status with no default record.

---

## CDM-01 — High: FIXED — HTA/basis/min-price state-valid

**Current evidence:** `signForwardContract` stores `type:'forward'` for the whole family with a `pricingVariant` seam (`marketing-contracts.ts:368-412`; reader `markets.ts:62-64`), so `invariants.ts:1045-1063` accepts them. `priceHtaContract` sets `htaPriced:true` (`:420-471`). Probes b/b2 signed/priced/ticked forward, hta, basis, min_price and deferred_pay with `INV OK` after each.

**Fix status:** fixed; keep the `pricingVariant` seam and the sign→price→tick regression for every type.

## CDM-02 — High: FIXED — force majeure state-derived and state-valid

**Current evidence:** `claim_force_majeure` reads `state.forceMajeure` plus a recorded `SAFETY_INSPECTION_DONE` notice / `programsState` key and ignores caller booleans (`advanced-systems.ts:1163-1180`); probe b `CLAIM_DENIED` with three `ignoredArgs`; probe b2 grant → `ACT_OF_GOD`, `INV OK`. See CDM-16 for the accounting caveat.

**Fix status:** fixed; keep state-derived evidence and the grant+tick regression.

## CDM-03 — High: FIXED — engine-set contract pricing

**Current evidence:** `sign_marketing_contract` rejects caller `price`/`priceCents` (`registry/markets.ts:862-880`); `signForwardContract` derives price from market spot (`marketing-contracts.ts:286-317`); `forwardOfferPriceCents` (`:148-161`) gives 460→481 at `FORWARD_PREMIUM_BPS=450`; min-price floor and basis are engine-computed. Probe b/b2 verified all.

**Fix status:** fixed; keep the caller-price rejection and safe-integer notional checks.

## CDM-04 — High: FIXED — options real and balanced

**Current evidence:** `optionPremiumCentsPerUnit`/`optionMarginCents` (`options.ts:28`, `:52`), `shouldExerciseOption` (`:196`), `settleOptionPosition` (`:207`), `settle_option` ignores caller `underlyingPriceCents` (`advanced-systems.ts:742-851`). Probe d: long call 160¢ premium, +600¢ exercise, short put 600¢ margin, all INV+LEDGER OK.

**Fix status:** fixed; keep the caller-mark-ignored guard and long/short × ITM/OTM regressions.

## CDM-05 — Critical: FIXED — futures loss posting

**Current evidence:** `futuresSettlementEntries` (`market-system.ts:668-710`) returns `cash = max(0, margin + P&L)`, a `marketing` debit for losses and `accounts_payable` credit beyond margin; `enforceFuturesMaintenance` (`:717-771`) shares it. Probe d forced −23,000¢ loss: `accounts_payable` 19,320¢, ledger balanced.

**Fix status:** fixed; add a dedicated Night forced-liquidation regression asserting `MARGIN_LIQUIDATION` + `assertLedgerBalanced` (not reproduced in this probe set).

## CDM-06 — High: FIXED — negotiated-price mint closed

**Current evidence:** `createNegotiationSession` persists engine-derived `fairPriceCents`/`runSeed` (`negotiation.ts:46-50`, `:208-216`); `submitNegotiationOffer` uses persisted values (`:284-300`); `negotiatedSalePriceWithinBand` bounds settlement to `[0.5x,2x]` of the engine mark (`:52-69`), enforced in `settle_negotiated_sale` (`advanced-systems.ts:516`). Code-verified in this audit (no negotiation call in probes).

**Fix status:** fixed; keep the engine-mark binding and band.

## CDM-07 — Medium: FIXED — market rhythm

**Current evidence:** dispatcher seeds `marketRhythm: { appliedReports: [] }` (`dispatcher.ts:366-377`); `manage_markets` exposes `calendar`/`bid` (`registry/market-rhythm.ts:24`); observation `marketReport` view (`observe.ts:1191-1198`). Probe a verified all.

**Fix status:** fixed.

## CDM-08 — Medium: FIXED — collections and buyer default

**Current evidence:** `settleDueForwardContracts` deferred payments (`:483-555`), buyer-default haircut + delayed collection (`:556-645`), `settleDueCollections` (`:76-124`), `appeal_contract_default` + `clearBuyerDefaultMarkers` (`market-channels.ts:48`, `marketing-contracts.ts:61`). Probe c verified haircut, 30-day collection, standing/blacklist/reputation; invariants OK.

**Fix status:** fixed.

## CDM-09 — Medium: FIXED — roll/cancel/limit

**Current evidence:** `contractRollOutcome`/`contractCancelOutcome` (`marketing-contracts.ts:952`, `:999`) called by `roll_forward_contract`/`cancel_forward_contract` (`advanced-systems.ts:861`, `:1000`) with real ledger postings (probe b); `place_limit_order` (`registry/markets.ts:765`) honestly reports `fillSimulated:false`, `cashEffectCents:0`.

**Fix status:** fixed; CDM-18 is a new accounting caveat, not a regression.

## CDM-10 — Info: FIXED — no duplicate registration

**Evidence:** `TOOL_BY_NAME` throws on duplicates (`registry.ts:407-417`); probe a found all 25 target tools present in `availableTools(session)`, each registered once.

**Fix status:** fixed / verified clean.

---

## Verification commands (no live provider)

```sh
/workspace/.tools/bun /tmp/opencode/probe-v3-cdm-a.ts         # orientation/registry/levers
/workspace/.tools/bun /tmp/opencode/probe-v3-cdm-b.ts         # sign variants, price_hta, roll/cancel, force-majeure deny, ticks
/workspace/.tools/bun /tmp/opencode/probe-v3-cdm-b2.ts        # min_price/deferred_pay/force-majeure grant, invariants
/workspace/.tools/bun /tmp/opencode/probe-v3-cdm-c.ts         # deferred delivery, buyer default haircut, delayed collection
/workspace/.tools/bun /tmp/opencode/probe-v3-cdm-d.ts         # options and adverse futures close, ledger balance
/workspace/.tools/bun /tmp/opencode/probe-v3-cdm-e.ts         # plans and forecast submission/scoring
/workspace/.tools/bun /tmp/opencode/probe-v3-cdm-f.ts         # 365-day scripted year NAV/profit
/workspace/.tools/bun /tmp/opencode/probe-v3-cdm-g.ts         # seller shortfall penalty/default markers
/workspace/.tools/bun /tmp/opencode/probe-v3-cdm-control.ts   # baseline Night cash drain
/workspace/.tools/bun /tmp/opencode/probe-v3-cdm-schemas.ts   # provider-facing tool schemas
/workspace/.tools/bun /tmp/opencode/probe-v3-cdm-catalog.ts   # option contract catalog rows
```

Probe files live under `/tmp/opencode/` (outside the repository). Injections (graded inventory lot, `forceMajeure` seam, buyer-default application, synthetic evening/morning `SimClock`) are disclosed in the stage docs and do not modify engine code.
