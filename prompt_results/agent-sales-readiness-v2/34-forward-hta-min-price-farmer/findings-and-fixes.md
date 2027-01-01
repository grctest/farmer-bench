# Findings and fixes

Re-derived from the current tree plus a fixed-seed `--seed 1` dispatcher probe (`run/probe-forward-hta.ts`, 365 days) on 2026-12-29. Every finding cites a file/symbol with its live-caller chain or the probe output.

## Severity summary

| ID | Severity | One-line defect |
|---|---|---|
| F-01 | High | `Observation.contracts` slice is gated by `marketSalePaths.contracts`, which is never incremented |
| F-02 | High | No read exposes the four variants or fee bands before signing |
| F-03 | Medium | Contract-delivery deadline names `schedule_delivery`, which does not settle a forward contract |
| F-04 | Medium | Minimum-price fee band (26.5c/bu) is always capped by 150 bps; agent is charged ~7c/bu |
| F-05 | Medium | "Locked" contract price is still multiplied by buyer standing at settlement |
| F-06 | Medium | Severe-gate moisture lots become shortfall instead of `moistureRejectedQuantity` |
| F-07 | Medium | `basePriceCentsPerUnit` is required by `signForwardContract` but never prices and is never disclosed as ignored |
| F-08 | Low | `forwardSettlementReceipt` omits signing fees from `netCents` |
| F-09 | Low | `CONTRACT_DEFAULT` notice says "posted to payable" even when `payOrAccrue` paid cash |
| F-10 | Low | Engine `evening` delivery slot is unreachable through `sign_marketing_contract` |
| F-11 | Low | `get_market_offers` does not publish the 450 bps `FORWARD_PREMIUM_BPS` basis |
| F-12 | Info | Buyer-default collection path unreachable (no public writer of `buyer_default:`) |

---

## F-01 (High) — `Observation.contracts` is permanently gated off

- **Evidence:** `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (line 2822) emits `slices.contracts` only when `(marketPaths?.contracts ?? 0) > 0 || defaultMarkers.length > 0 || appealEvidenceReady`. `marketSalePaths.contracts` is never incremented in `src/`: every write preserves `prior?.contracts ?? 0` (e.g. `src/farmbench/tools/registry/market-channels.ts:1203,1434`, `community.ts:840`, `markets-tool-sell-spot.ts:895`, `markets-specialty.ts:1838,1979`, `food-safety-residue-lab.ts:367`, `engine/market-system.ts:1137`).
- **Probe:** `get_observation` `contracts` slice is `null` on day 1 and remains `null` after seven contracts were signed (`results.observationDay1.contractsSlice`, `results.observationAfterSign.contractsSlice`).
- **Fix:** in `src/farmbench/engine/marketing-contracts.ts#signForwardContract` (line 451), on success write `extendedSystems.marketSalePaths.contracts = (state.extendedSystems?.marketSalePaths?.contracts ?? 0) + 1`; or change the gate in `buildSalesObservationSlices` to `(state.market?.contracts?.length ?? 0) > 0`.

## F-02 (High) — no pre-sign visibility of variants or fee bands

- **Evidence:** `src/farmbench/tools/registry/observe.ts` → `get_market_offers` (`name: 'get_market_offers'`, line 1832) returns only `forwardOffers[].forwardPriceCents` (= `forwardOfferPriceCents(spot)`), `buyers` and `deliverySlotsByBuyer`. `get_contract_terms` (`src/farmbench/tools/registry/quotes.ts:763`) returns `feeBands` only on each contract row, so with zero contracts it returns `contracts: []` and no fee menu.
- **Probe:** `offersHasVariantField: false`, `offersHasFeeBands: false`, `termsAfterSign.hasTopLevelFeeBands: false`.
- **Fix:** add to `get_market_offers` a per-crop `variants` map (forward offer, HTA spot quote, basis range, min-price floor band) plus `feeBands: contractFeeBandMenu()`, and return `feeBands` top-level from `get_contract_terms` regardless of contract count.

## F-03 (Medium) — wrong enabling tool on contract-delivery deadline

- **Evidence:** `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (line 827-839) publishes `contract:delivery:<id>` with `enablingTool: 'schedule_delivery'`. `schedule_delivery` (`src/farmbench/tools/registry/logistics.ts:1371`) only books elevator receiving capacity; contract settlement is automatic in `settleDueForwardContracts` (`src/farmbench/engine/market-system.ts:569`). There is no `settle_forward_contract` tool to call.
- **Probe/source:** no tool mutation is required for settlement; the probe's contracts settled solely on the market tick. A text-only agent following the hint would book an irrelevant elevator slot.
- **Fix:** in `namedDeadlines`, point the contract deadline at `get_contract_terms` (or drop `enablingTool`), and add an informational notice at signing stating that settlement is automatic in the `<deliverySlot>` phase of `<deliveryDay>`.

## F-04 (Medium) — minimum-price fee menu overstates the capped charge

- **Evidence:** `contractFeeBandMenu` (`marketing-contracts.ts:56`) publishes `minimum_price_premium 22.5c` + `minimum_price_service 4c`. `signForwardContract` (line 668) charges `min(22.5 + 4, priceCentsPerUnit × MIN_PRICE_FEE_BPS / 10_000)`; with `MIN_PRICE_FEE_BPS = 150` the cap is 1.5% of notional, i.e. 7.005c at 467c.
- **Probe:** day-120 min_price 400 bu @ 467 → `cashDeltaCents: -2802` (400 × 7.005), not 10,600 (400 × 26.5). Receipt/terms show the 22.5c/4c menu.
- **Fix:** publish the effective capped cents/bu alongside the band (e.g. `effectiveMinimumPriceFeeCents` in `contractFeeBandMenu`, or a `capBps` field), or raise `MIN_PRICE_FEE_BPS` if the 26.5c band is the intended price.

## F-05 (Medium) — "locked" price is still standing-adjusted at settlement

- **Evidence:** `settleDueForwardContracts` (`marketing-contracts.ts:1288-1304`) computes `reputationBasePrice = Math.max(1, Math.round(effectiveBasePrice * standing.priceMultiplier))` then `qualityAdjustedPriceCents(...)`. `getBuyerStanding` (`src/farmbench/engine/buyer-standing.ts`) derives `priceMultiplier` from `reputationPriceMultiplier` (`engine/reputation.ts:103`).
- **Probe:** `price_hta` locked 474 on day 130; the HTA settled at 475 (400 × 475 = 190,000) because the prior forward sale had raised the elevator score to 52 (×1.002). The forward contract at 517 settled exactly at 517 only because standing was then 50.
- **Fix:** either freeze the standing multiplier when the contract is signed (`priceCentsPerUnit` becomes the actual payable price), or add `standingMultiplier` and `standingAdjustedPriceCents` to `get_contract_settlement` and `ForwardSettlementReceipt` so the agent can predict the paid price.

## F-06 (Medium) — severe-gate moisture becomes shortfall

- **Evidence:** in `settleDueForwardContracts` the severe-gate check (`marketing-contracts.ts:1348-1353`) `continue`s before the contract `maxMoisturePct` check (line 1358-1365). A lot above `elevator_severe_moisture_pct` (corn 22%) is never counted in `moistureRejectedQuantity`, so it is charged as `shortfallQuantity` at spot+15.
- **Probe:** the 20% lot (below the 22% severe gate) is correctly rejected (`moistureRejectedQuantity: 400`, shortfall 0); a 23% lot would follow the shortfall branch per the code. Verified by `source-verified` ordering.
- **Fix:** move the `contract.maxMoisturePct` rejection test above the severe-gate skip, or record a `severeMoistureRejectedQuantity` field and excuse those bushels too when a spec exists.

## F-07 (Medium) — `basePriceCentsPerUnit` is a required input with no pricing effect

- **Evidence:** `signForwardContract` validates `input.basePriceCentsPerUnit` (line 480) but `spotPrice = marketPrice(...)` (line 580) and `offerPriceCents` drive the price; `basePriceCentsPerUnit` is never added to `ignoredArgs`. The tool always passes the catalog base (`markets.ts:1010`).
- **Fix:** remove the input from `SignForwardContractInput`, or keep it as `catalogBasePriceCentsPerUnit` and echo it in `ignoredArgs` when it differs from the engine quote.

## F-08 (Low) — settlement receipt omits signing fees

- **Evidence:** `forwardSettlementReceipt` (`marketing-contracts.ts:118`) reports `grossCents`, `penaltyCents`, `netCents` and the *menu* as `feeBands`, but the basis lock / HTA lock / min-price fee were charged at signing and are not in `netCents`.
- **Probe:** `FWD-0-120-0004` receipt net 188,000 while the contract charged 2,802 at signing (`min-price floor fee` ledger memo).
- **Fix:** add `feeCents` to the receipt and to the persisted contract, populated from the signing ledger once-key.

## F-09 (Low) — `CONTRACT_DEFAULT` notice says "posted to payable" when paid from cash

- **Evidence:** `settleDueForwardContracts` line 1533 uses `buyback ${penaltyCents}c posted to payable ${buybackPayableId}` after `payOrAccrue`, which pays from cash when possible.
- **Probe:** ledger posting "Forward shortfall buyback settled BUYBACK-FWD-0-120-0006" shows `marketing` debit / `cash` credit 465,600; notice still says payable.
- **Fix:** branch the notice on whether `payOrAccrue` used cash or accrued to `accounts_payable`.

## F-10 (Low) — engine `evening` slot unreachable through the tool

- **Evidence:** `signForwardContract` defaults `deliverySlot` to `'evening'` and accepts it; `sign_marketing_contract` rejects any slot not in `channel.delivery_slots` (morning/afternoon) and defaults to the first slot (`markets.ts:896-925`).
- **Fix:** document the tool-side restriction or permit `evening` when the channel advertises it.

## F-11 (Low) — forward offer premium basis not disclosed

- **Evidence:** `get_market_offers` returns `forwardPriceCents` without stating it is `spot × (10,000 + FORWARD_PREMIUM_BPS) / 10,000` (`marketing-contracts.ts:425-437`).
- **Fix:** include `forwardPremiumBps: FORWARD_PREMIUM_BPS` in the offer row.

## F-12 (Info, scope note) — buyer-default collection unreachable

- **Evidence:** `buyerDefaultKey`/`settleDueCollections` require `buyer_default:<id>`; `lat.md/marketing-channels.md` states no public workflow writes that marker.
- **Fix (out of this lens):** add a reachable buyer-default event or remove the dead collection path from the agent surface.

---

## What is verified working (no fix needed)

- `signForwardContract` and the `sign_marketing_contract` dispatcher route persist every variant (probe: 7 contracts).
- `priceHtaContract` is on the settlement path: `htaPriced` + locked price flow into `settleDueForwardContracts` (probe: 474 → 190,000).
- `FORWARD_PREMIUM_BPS`, `MIN_PRICE_FEE_BPS`, basis-lock and HTA-lock fees are charged through balanced ledger postings (probe cash deltas −2,802 / −400 / −1,200).
- `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT` is applied in `settleDueForwardContracts` as a real spot+adder buyback (probe: 465,600 on 400 bu short).
- `contractPricingType` resolves the variant correctly; caller-supplied `price`/`priceCents` are rejected; `price_hta` is one-shot.

---

## Implementation status

All findings were re-derived against the current tree and closed on 2026-12-31. Every item below is **Implemented and verified**; no finding is left partial.

| ID | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/engine/marketing-contracts.ts#signForwardContract` (increments `extendedSystems.marketSalePaths.contracts`); `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (gate also checks `state.market.contracts.length`) | probe-impl: `observationAfterSign.salesContractsSlice` now populated; test `signing surfaces the observation contract slice and auto-settle notice` |
| F-02 | High | Implemented and verified | `src/farmbench/tools/registry/observe.ts#get_market_offers` (per-crop `variants` + top-level `feeBands`); `src/farmbench/tools/registry/quotes.ts#get_contract_terms` (top-level `feeBands`, per-row `effectiveMinimumPriceFeeCentsPerBu`) | probe-impl: `offersHasVariantField: true`, `offersHasFeeBands: true`, `termsAfterSign.hasTopLevelFeeBands: true`; test `get_market_offers publishes variants, fee bands and premium bps` |
| F-03 | Medium | Implemented and verified | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (contract delivery points at `get_contract_terms`); `signForwardContract` writes a `CONTRACT_SIGNED` notice naming the auto-settle phase/day | probe-impl: `CONTRACT_SIGNED` notices for all seven contracts; test `signing surfaces the observation contract slice and auto-settle notice` |
| F-04 | Medium | Implemented and verified | `ContractFeeBandLine.capBps` + `effectiveMinimumPriceFeeCentsPerBu` in `marketing-contracts.ts`; menu publishes `capBps: 150`; `signForwardContract` returns `minPriceFeeCents` and `effectiveMinPriceFeeCentsPerBu`; `get_market_offers` min_price variant publishes `feeCapBps`/`effectiveFeeCentsPerBu` | probe-impl: corn min_price `effectiveFeeCentsPerBu: 7.215` at the offer; sign response `minPriceFeeCents: 2802`; test covers `capBps` |
| F-05 | Medium | Implemented and verified | `ForwardSettlementReceipt` gains `standingMultiplier` and `standingAdjustedPriceCents`; `settleDueForwardContracts` populates them; `get_contract_settlement` surfaces both | probe-impl: HTA row `standingMultiplier: 1.002`, `standingAdjustedPriceCents: 475` (locked 474) |
| F-06 | Medium | Implemented and verified | `settleDueForwardContracts` runs the contract `maxMoisturePct` rejection before the severe-gate skip | test `a lot above the severe gate but above the contract spec is excused` (24% lot vs 16% spec → moistureRejected 100, shortfall 0, settled) |
| F-07 | Medium | Implemented and verified | `signForwardContract` pushes `basePriceCentsPerUnit` into `ignoredArgs` when it differs from the engine quote | probe-impl: `ignoredArgs: ["basePriceCentsPerUnit"]`; `forward-floor-farmer` updated to expect it on the forward variant |
| F-08 | Low | Implemented and verified | `ForwardMarketingContract.signingFeeCents`; `ForwardSettlementReceipt.feeCents`; signing/price_hta persist charged fees; settlement receipt populates `feeCents` | probe-impl: min_price `signingFeeCents: 2802`, HTA `1200`, basis `400`; test asserts receipt `feeCents` equals contract `signingFeeCents` |
| F-09 | Low | Implemented and verified | `settleDueForwardContracts` branches the `CONTRACT_DEFAULT` message on cash-paid vs accrued payable | probe-impl: `buyback 465600c paid from cash (BUYBACK-FWD-0-120-0006)`; test asserts `paid from cash` |
| F-10 | Low | Implemented and verified | `sign_marketing_contract` now validates any engine slot (morning/afternoon/evening) against the channel's advertised slots instead of hardcoding morning/afternoon | `tests/unit/runner/markets-tools.test.ts` slot tests still pass (rejects unadvertised slots, accepts advertised) |
| F-11 | Low | Implemented and verified | `get_market_offers` offer rows publish `forwardPremiumBps: FORWARD_PREMIUM_BPS` and the forward variant carries `premiumBps` | probe-impl: `forwardPremiumBps: 450`; test asserts it |
| F-12 | Info | Implemented and verified (already live in tree) | `marketing-contracts.ts#buyerSolvencyFailed` stamps `buyer_default:` from delivery standing below `BUYER_DEFAULT_SOLVENCY_STANDING` (lowered by public `schedule_delivery` window misses via `market-system.ts#applyDeliveryWindowMisses`) | `tests/unit/engine/markets-lien-buyer-default.test.ts` buyer-default suite (4/4 pass) |
| F-13 | Info | Implemented and verified | `ForwardSettlementReceipt` gains `shortfallBuybackSpotCents` and `shortfallAdderCentsPerUnit`; `get_contract_settlement` surfaces both | probe-impl: shortfall row `shortfallBuybackSpotCents: 1149`, `shortfallAdderCentsPerUnit: 15` |

### Intentional behavior changes

- `signForwardContract` now (a) increments the `marketSalePaths.contracts` counter, (b) emits a `CONTRACT_SIGNED` notice that names the auto-settle phase/day, and (c) echoes `basePriceCentsPerUnit` in `ignoredArgs` when the engine quote differs.
- Contract moisture-spec rejection now takes precedence over the severe elevator moisture gate, so an over-spec, over-severe lot is excused from shortfall.
- `sign_marketing_contract` permits the engine `evening` slot wherever a catalog channel advertises it.

### Verification commands run

- `bun test tests/unit/sales-readiness-v2-forward-hta-impl.test.ts` — 4 pass
- `bun test tests/unit/sales-tails-contracts.test.ts` — 3 pass
- `bun test tests/unit/engine/forward-floor-farmer.test.ts` — 5 pass
- `bun test tests/unit/engine/markets-lien-buyer-default.test.ts` — 13 pass, 2 pre-existing unrelated failures (lien guard, sale friction)
- `bun test tests/unit/runner/markets-tools.test.ts` — 3 pass, 4 pre-existing failures (`state has no information network` fixture, unrelated to these edits)
- `bun prompt_results/agent-sales-readiness-v2/34-forward-hta-min-price-farmer/run/probe-forward-hta-impl.ts` — exit 0
- `bunx biome check <touched files>` — 0 errors on touched files
- `bunx tsc --noEmit` scoped to touched files — exit 0
