# Findings and fixes - flower holiday demand

Severity-ranked findings for the holiday-pulse lens. Every row cites either a file/symbol pair with its live-caller chain or a fixed-seed probe result from `probes/probe-64-flower-holiday.seed1.out` (`bun run prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/probes/probe-64-flower-holiday.ts`, seeds `'1'` and `'2'`).

Defect classes are ranked separately as the prompt requires: **advisory-only helper**, **notice-only tool**, **silent default**, **caller-supplied price**, plus **mint defect** and **dead/duplicate code** where the evidence is a value error rather than a missing path.

| Id | Severity | Class | Title |
|---|---|---|---|
| F-01 | High | silent default / runtime defect | `buildObservation` throws `NON_BUSHEL_LOT` on a held flower lot and never surfaces flowers with the right enabling tool |
| F-02 | High | mint defect | `settle_florist_demand` debits bunch quantity but not `valueCents`; cull leftovers keep full value |
| F-03 | High | advisory-only helper | No holiday demand mechanic: generic seasonal Gaussian only, out of the cut season, demand cap has no day input, prompt-64 lens prices corn |
| F-04 | High | silent default (price cap) | Price spikes cannot be captured: settlement is capped at harvest book value |
| F-05 | Medium-High | dead/forked authority | Two florist settlement authorities with different prices, caps, labour and units |
| F-06 | Medium-High | mint defect / notice-only | Dead flower lots keep ~98% book value; expiry is notice-only; shelf-life gate never applies to raw flowers |
| F-07 | Medium | advisory-only helper (doc) | `flowers.md` says "daily" florist demand; the code draws once per crop per year |
| F-08 | Medium | silent default | `hold_flowers` hint resolves to `hold_produce`, which rejects flower lots |
| F-09 | Medium | dead/duplicate code | Seasonal shape and volatility are unregistered literals; `BASE_PRICES_CENTS` has zero callers |
| F-10 | Low | silent default | `NON_BUSHEL_LOT` refusal names no enabling tool or redirect |
| F-11 | Low | advisory-only helper | Market report rhythm has no flower report |
| F-12 | Low | caller-supplied price (inconsistent) | Caller price aliases are rejected on `sell_spot` but echoed on `sell_direct` / `settle_florist_demand` |
| F-13 | Medium | silent default | `settle_florist_demand` bypasses the flower cold-chain gate that `sell_direct` enforces |

---

## F-01 - High - `buildObservation` throws on a held flower lot

**File/symbol:** `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (line 1248), `spotQuoteForLot` call at line 1315, `enablingTool: 'sell_spot'` at line 1363; `src/farmbench/engine/markets.ts#spotQuoteForLot` (lines 843-861); `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock` (lines 287-308).

**Live-caller chain:** `observe.ts#buildObservation` (line 4013) → `observe-views.ts` `buildObservationTail` (line 5338) → `buildSalesObservationSlices` (line 1248) → `spotQuoteForLot(state, lot.id)` (line 1315) → `bushelOnlyLotBlock` returns a non-null block for any flower lot → `throw new ToolInputError("NON_BUSHEL_LOT: ...")` (markets.ts lines 858-861).

**Probe (seed-independent):**

```
PROBE observation { id: "L-000-FLOWER", ok: false, code: "VALIDATION_ERROR",
  message: "NON_BUSHEL_LOT: cut_flowers is a bunch lot; bushel-only outlets cannot settle bunches" }
PROBE observation { id: "L-FLOWER-PROBE", ok: true, salesKeys: null }
```

The second id sorts past the four-lot `SALES_SLICE_LIMIT`, so the flower lot is silently omitted (and the sales slice is pruned to `undefined`) instead of throwing. Both outcomes are wrong: with a low id the whole observation crashes; with a high id the flower never appears.

**Impact:** an agent that holds any flower bunch can lose its entire observation - the primary perception tool - depending only on inventory id ordering. When it does not crash, the flower lot is invisible, and every lot that is shown is advertised as `sell_spot`, which cannot sell bunches.

**Fix:** in `buildSalesObservationSlices`, branch on `isFlowerLot(lot)` before the spot quote:
- resolve the outlet through `flowerCoolingGate(state)` and the `florist_direct` channel (or `marketPriceForLot` with the `bunch` unit);
- set `enablingTool: 'sell_direct'` (and `flower_cull` for cull grade);
- never pass an ornamental lot to `spotQuoteForLot` without `allowOrnamental: true`;
- reserve the flower row inside the slice cap so it cannot be silently dropped.
Add a regression probe that builds an observation with a flower lot as `L-000-FLOWER`.

---

## F-02 - High - mint defect in `settle_florist_demand`

**File/symbol:** `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` (lines 470-671), inventory rewrite at lines 583-613; `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` (lines 873-917); `src/farmbench/engine/scoring.ts#computeNav` (inventory sum, lines 771-774).

**Live-caller chain:** `settle_florist_demand` tool (`src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`, lines 600-650) → `settleFloristDemand` → hand-written inventory `flatMap` (lines 583-613) → persisted `valueCents` → `computeNav` inventory bucket.

**Probe (seed-independent):**

```
PROBE forged-and-repeat {
  leftoverLot: { id: "L-000-FLOWER", quantity: 200, unit: "bunch", valueCents: 195000, grade: "cull" },
  forgedRevenueCents: 65000, forgedCashDelta: 65000,
}
```

Starting lot: 300 bunches, value 195,000c. After selling 100 bunches for 65,000c cash, the 200 leftover bunches are stamped `cull` but still carry the full 195,000c (975c/bunch), and the settlement record reports `culledBunches: 200` even though the bunches remain in inventory.

**Impact:** total assets rise by the cash proceeds while the inventory asset is untouched - a NAV mint, not a cosmetic label. The settlement ledger stays balanced (cash vs crop_sales), so the invariant gate cannot catch it.

**Fix:** in the settlement transaction:
- consume the taken bunches through `consumeInventoryQuantity` (it prorates `valueCents`);
- write the leftover lot down to its cull basis (`1 - GRADE_DISCOUNTS.cull`) or zero, posting a balanced `losses` debit / `inventory` credit with a once-key per lot/day;
- set `culledBunches` from the quantity actually removed or written down, not from the leftover that stays in stock.

---

## F-03 - High - no holiday demand mechanic

**File/symbol:** `src/farmbench/engine/markets.ts#seasonalMarketFactor` (lines 541-565), `#DEFAULT_PRICE_PROFILES` (cut_flowers, lines 437-448), module constants `PRE_HARVEST_PREMIUM`/`HARVEST_DISCOUNT` (lines 479-480); `src/farmbench/engine/flower-enterprise.ts#floristDemandCapBunches` (lines 430-445); `src/farmbench/runner/lifecycle-drivers-environmental.ts#FLOWER_SALES_LENSES` (lines 1552-1610) and `#marketLens` (lines 718-740).

**Live-caller chain:** `createMarketSystem` (market-system.ts line 469) → `stepMarketPrices` (markets.ts line 568) → `seasonalMarketFactor` (lines 614, 630); `flowerDemandHeadroom` (flower-enterprise.ts line 447) → `floristDemandCapBunches` (line 430) ← `settleFloristDemand` (line 476) and `flowerEnterpriseBudget` (line 901).

**Probe:**

```
PROBE seasonal-factor { day45: 1.0400, day93: 1.0226, day204: 0.9559, day250: 0.9001 }
PROBE market-path { day45: 658, day45RankAmong365: 130, maxDay: 28, maxPrice: 710,
  seed2: { day45: 661, day250: 572 } }
PROBE demand-cap { seed1_cut_flowers_year0: 249, seed1_cut_flowers_year1: 456, seed2_cut_flowers_year0: 211,
  note: "signature has no day parameter: one draw per crop per year" }
```

The crop year runs March-February (`core/calendar.ts#runDayFromCalendarDate`): day 45 is April 14 and day 250 is November 5, while the `cut_flowers` cut windows are June 1-September 20 (days 93-204, `catalog/data/crops/cut_flowers.json`). Both seasonal peaks fall outside the season in which flowers exist. During the cut season the factor falls from +2.3% to -4.4%. Day 45 ranks 130th of 365 prices under seed 1. No code, catalog row or tool knows a holiday date; the only mention is the comment at `markets.ts:435`. The demand cap is drawn once per crop per year with no day or price input. The prompt-64 counterfactual (`FLOWER_SALES_LENSES` → `marketLens`) stocks a **corn** lot and reprices the **corn** key at 650 vs 300 - it exercises no flower, pulse, capacity or perishability.

**Impact:** the central mechanic of the lens does not exist. An agent cannot identify a holiday pulse, cannot sell more because of one, and cannot earn more because of one. The published proxy lane attributes a corn-market delta to a flower strategy.

**Fix:**
- Add a validated catalog holiday-demand table (`cropId`, `windowStartDay`, `windowEndDay`, `priceMultiplier`, `demandMultiplier`) and hash it with the bundle.
- Consume it in both `floristDemandCapBunches` and the seasonal target so price and quantity move together.
- Pair holiday windows with reachable production (greenhouse/forced bloom) or move the cut windows; a February pulse with a June-September cut window is unreachable.
- Replace the corn proxy with a flower lot sold through `florist_direct` with a flower cooler, and assert a positive NAV delta between a holiday window and a flat window.

---

## F-04 - High - price spikes cannot be captured (book-value cap)

**File/symbol:** `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (lines 476-718), payable cap at lines 694-698; `src/farmbench/tools/registry/market-channels.ts` (lines 1204-1241); `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` (lines 560-573); `src/farmbench/engine/crop-completion.ts` (flower harvest value, lines 1592-1601); `src/farmbench/engine/crop-quality.ts` (flower `valueFactor`, line 942); `src/farmbench/engine/labor.ts#flowerCutHoursValueFactor` (lines 207-215).

**Live-caller chain:** `sell_direct` (market-channels.ts line 1204) → `settledLotPriceCents`; `settle_florist_demand` (diversification.ts line 626) → `settleFloristDemand` → `settledLotPriceCents` (flower-enterprise.ts line 560). Book value comes from the harvest overlay.

**Probe:**

```
PROBE spike-capture {
  marketPriceCents: 300,  directPriceCentsPerUnit: 327, directCashDelta: 26700, demandRevenueCents: 15000,
  marketPriceCents: 650,  directPriceCentsPerUnit: 650, directCashDelta: 59000, demandRevenueCents: 32500,
  marketPriceCents: 1000, directPriceCentsPerUnit: 650, directCashDelta: 59000, demandRevenueCents: 32500,
}
```

A +54% close (650 → 1000) produces zero extra proceeds because `Math.min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)` binds at the 650c book. The book cannot exceed 650c: `valueFactor = clamp(1 - GRADE_DISCOUNTS[grade], 0.35, 1)` and `flowerCutHoursValueFactor <= 1`. Downside, however, passes through (300c close settled at 327c direct / 300c demand).

**Impact:** an agent carries all the price downside and cannot capture any holiday upside on stored bunches. The pulse is economically inert even if it were made visible.

**Fix:** treat a stored commodity lot's book value as cost basis (`bookValueIsCostBasisOnly`) or revalue lots at the evening close before settlement, so `gradeAdjustedMarketPriceCents` is the payable authority. Keep the anti-mint rule in the other direction: the book must never *raise* a zero or refused quote.

---

## F-05 - Medium-High - two forked florist settlement authorities

**File/symbol:** `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` (lines 470-671) and `#FLORIST_DEMAND_MIN_BUNCHES`/`#FLORIST_DEMAND_MAX_BUNCHES` (lines 38-39); `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` (`sell_direct`, lines 466-1376); `src/farmbench/catalog/data/markets/markets.json` (`florist_direct`, lines 101-116).

**Live-caller chain:** `settle_florist_demand` tool → `settleFloristDemand` (annual cap, raw market quote, no premium, no standing, no labour, no cooler gate); `sell_direct` tool → `directSalePriceCents` + `settledLotPriceCents` + `sellSpotLot` (2,400 bunches/day, standing-scaled premium, labour charge, cooler gate).

**Probe:**

```
PROBE spike-capture (300c close): direct 327c, cash +26,700c; demand 300c, revenue 15,000c
PROBE spike-capture (650c close): direct 650c, cash +59,000c; demand 650c, revenue 32,500c
PROBE demand-cap: 249 bunches/year (seed 1) vs florist_direct 2,400 bunches/day
PROBE cooler-gate: direct COOLING_REQUIRED; demand OK, 6,500c
```

**Impact:** the same bunch is worth different amounts depending on which "florist" path is used; the documented daily demand story is governed by a cap three orders of magnitude smaller than the channel; and one path lets an agent skip the cooler investment entirely.

**Fix:** one authority. Either settle demand through the `florist_direct` channel (all terms apply), or make `settleFloristDemand` share the channel's premium/standing/labour/capacity/cooler checks. Delete the duplicate cap.

---

## F-06 - Medium-High - incomplete perishability write-down

**File/symbol:** `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (flower branch, lines 1275-1364; loss cap lines 1341-1348); `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality` (lines 153-209); `src/farmbench/engine/flower-enterprise.ts#advanceFlowerEnterpriseNight` (lines 980-1036); `src/farmbench/engine/value-added-processing.ts#SHELF_LIFE_SPOILAGE_SHARE` (line 294), `#gradedLotSaleGate` (lines 481-512), `#advanceProcessingNight` (lines 1196-1305).

**Live-caller chain:** `agronomy.ts` Night pass (line 2196) → `advanceStoredCropQuality` → `advanceFlowerQuality`; `labor-system.ts#runNightDomainPasses` (lines 533-534) → `advanceProcessingNight` and `advanceFlowerEnterpriseNight`; `gradedLotSaleGate` ← `gradedLotSettlementBlock` ← `sellSpotLot` (markets.ts line 994), `sell_direct` (market-channels.ts line 854) and other outlets.

**Probe:**

```
PROBE perishability { nights: 10, grade: "cull", quantity: 294, valueCents: 191100,
  remainingVaseLifeDays: 0, valueAfterExpiryNotice: 191100,
  expiryNoticeIds: [ "NOTICE-FLOWER-EXPIRY-L-000-FLOWER" ] }
```

From 195,000c the lot lost 3,900c (2%) while reaching `cull` and zero vase life. The per-rung loss is 1% capped at 5%, and once the grade is `cull` no further loss applies. `SHELF_LIFE_SPOILAGE_SHARE` only runs for `valueAdded.batches`; `gradedLotSaleGate` returns null unless the lot id contains `-GRADED`. The expiry notice does not change value.

**Impact:** a fully dead flower lot stays on the balance sheet at ~98% value indefinitely, inflating NAV; the 60% spoilage share and the dated expiry gate give a false impression of coverage.

**Fix:** at zero vase life or `cull`, write the lot to its cull basis (or zero) with a balanced `losses`/`inventory` posting and a stable once-key, and optionally auto-dispose at the published per-bunch cost. Apply the same write-down when the florist settlement stamps a remainder cull. Extend the shelf-life gate to `isFlowerLot` or document that it does not cover ornamentals.

---

## F-07 - Medium - doc says "daily" demand, code draws annually

**File/symbol:** `lat.md/flowers.md#Cooler capacity and enterprise budget` (lines 51 and 61) vs `src/farmbench/engine/flower-enterprise.ts#floristDemandCapBunches` (lines 430-445).

**Live-caller chain:** `floristDemandCapBunches` → `flowerDemandHeadroom` → `settleFloristDemand` / `flowerEnterpriseBudget` / `flowerDemandRolloverSnapshot`.

**Probe:** `PROBE demand-cap` shows one value per crop per year (249 for seed 1 year 0, 456 year 1, 211 seed 2); the function signature has no day parameter and `uniform(seed, 'marketing', yearIndex, 'florist-demand:<crop>', 0)` passes the year index in the day slot.

**Impact:** an agent planning a holiday sale is told (by the docs) that demand is a daily quantity, but it is an annual budget consumed by one settlement key per day.

**Fix:** either draw per day (`uniform(..., state.clock.day, ...)`) and document the cap as daily, or correct `flowers.md` to "annual florist demand".

---

## F-08 - Medium - `hold_flowers` hint resolves to a tool that rejects flowers

**File/symbol:** `src/farmbench/engine/enabling-tool-aliases.ts#ENABLING_TOOL_NAME_ALIASES` (line 5: `hold_flowers: 'hold_produce'`); `src/farmbench/tools/registry/storage.ts#holdFlowers` (line 1758) and the registered `hold_produce` tool (line 3126); `src/farmbench/engine/crop-quality.ts#produceHoldingProfileForCrop` (lines 717-725); `src/farmbench/catalog/data/grain-handling.json` (`cut_flowers` is `handling_class: "ornamental"`, lines 292-293).

**Live-caller chain:** flower expiry notice / cooler readouts set `enablingTool: 'hold_flowers'` (`flower-enterprise.ts` line 1017, `observe-alerts.ts` lines 2676/4525/4610, `market-channels.ts` line 810) → `observe-alerts.ts#resolveEnablingTool` applies the alias map → `hold_produce` → `produceHoldingProfileForCrop('cut_flowers')` returns undefined → `NON_PRODUCE_CROP`. The real route is `manage_storage` action `hold_flowers` (`storage.ts` line 2391) → `holdFlowers` (line 1758) → `flowerCoolingGate` / `flowerCoolerCapacityGate`.

**Impact:** an agent following the engine's own hint is sent to a tool that refuses its lot.

**Fix:** map the hint to the registered action (`manage_storage action=hold_flowers`) or register a real `hold_flowers` tool; add a coverage assertion that every enabling hint resolves to a handler that accepts the domain.

---

## F-09 - Medium - seasonal parameters are unregistered literals; `BASE_PRICES_CENTS` is dead

**File/symbol:** `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES` (lines 339-449), `#BASE_PRICES_CENTS` (lines 458-464), module constants (lines 476-480), `#MARKET_BASE_PRICE_FALLBACK_PROVENANCE` (lines 467-474); `src/farmbench/engine/scenario.ts` (market base price + provenance, lines 643-674).

**Live-caller chain:** `DEFAULT_PRICE_PROFILES` ← `createMarketState`, `stepMarketPrices`, `seasonalMarketFactor`, `marketPriceUnit`, `futuresQuoteCents`; `BASE_PRICES_CENTS` has **zero** callers in `src/farmbench/` (only its own definition and the provenance citation string).

**Probe:** `PROBE provenance` shows only the base price is catalog-backed (`catalog:cut_flowers#provenance.economics`, confidence low). The profile's peak days and the volatility constants have no catalog or provisional-register row.

**Impact:** a catalog edit can change the flower base price but not its seasonal shape or volatility; the dead base-price table is a second authority that can drift silently.

**Fix:** move `pre_harvest_peak_day`, `harvest_peak_day`, `daily_volatility`, `mean_reversion`, `pre_harvest_premium` and `harvest_discount` into catalog data (or the provisional register with source-register rows). Delete `BASE_PRICES_CENTS` or make it the single fallback consumed by `stepMarketPrices`.

---

## F-10 - Low - `NON_BUSHEL_LOT` names no enabling tool

**File/symbol:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` (lines 139-145); `src/farmbench/engine/market-sale-paths.ts#bushelOnlyCropBlock` (lines 311-320); available redirect helper `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor`.

**Live-caller chain:** `sell_spot` tool → `bushelOnlyCropBlock(crop)` → `{ code, reason, expectedUnit, actualUnit, crop }` returned as the tool result; no `enablingTool`, no `redirect`.

**Probe:** `PROBE sell-spot-forged { code: "NON_BUSHEL_LOT", reason: "...", cashDelta: 0, inventoryDelta: 0 }`.

**Impact:** the sale is safely refused with no money movement, but the agent is not told to use `sell_direct`/`flower_cull`, contrary to the lens's rejection standard.

**Fix:** attach `enablingTool: 'sell_direct'` and a `redirect` from `cropSaleRedirectFor` to the refusal data.

---

## F-11 - Low - market report rhythm has no flower report

**File/symbol:** `src/farmbench/engine/market-rhythm.ts#MARKET_REPORTS` (lines 21-36); `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries` (`manage_markets`).

**Live-caller chain:** `manage_markets action=enable` → `enableMarketRhythm` → `advanceMarketRhythmNight` → `reportStepBps` for each due report.

**Evidence:** the four reports target corn/soybean/wheat/cattle/hog only. There is no flower report, so the "opt-in notice cadence around a price move" never touches a flower quote. This is not a bug if flowers are out of scope for reports, but the prompt's expected notice rhythm does not exist for this lens.

**Fix:** either add a flower demand report (tied to F-03's holiday calendar) or document that flowers are outside the report rhythm.

---

## F-12 - Low - inconsistent caller-price policy

**File/symbol:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` (lines 246-258, `INVALID_SALE` + `CALLER_PRICING_IGNORED`); `src/farmbench/tools/registry/market-channels.ts` (lines 924-932, echoed `ignoredArgs`); `src/farmbench/tools/registry/diversification.ts` (lines 630-637, echoed `ignoredArgs`).

**Live-caller chain:** all three are registered tools reached through the dispatcher; `IGNORED_SALE_PRICE_ARGS` is shared.

**Probe:** `sell_spot` rejects with a named reason; `settle_florist_demand` returns `ignoredArgs: ["demandCapBunches","priceCents"]` with `code: "OK"` and engine revenue.

**Impact:** no mint (all paths are engine-priced), but an agent gets a different contract per outlet: a hard rejection on spot versus an accepted-and-ignored call on direct/demand.

**Fix:** standardize on one policy (prefer the explicit `CALLER_PRICING_IGNORED` rejection) across every sale tool.

---

## F-13 - Medium - demand settlement bypasses the cold-chain gate

**File/symbol:** `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` (lines 470-671, no `flowerCoolingGate`) vs `src/farmbench/tools/registry/market-channels.ts` (lines 799-814) and `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate` (lines 435-505).

**Live-caller chain:** `sell_direct` → `flowerCoolingGate(state)` for any `isFlowerLot(lot)`; `settle_florist_demand` → `settleFloristDemand` with no such call.

**Probe:**

```
PROBE cooler-gate { directCode: "COOLING_REQUIRED", directEnablingTool: "hold_flowers",
  demandCode: "OK", demandRevenueCents: 6500 }
```

**Impact:** an agent can settle florist demand with no cooler at all, skipping the capital investment the other florist path requires - a silent default that also makes the perishability model easier to dodge.

**Fix:** call `flowerCoolingGate(state)` in `settleFloristDemand` (or route settlement through the channel handler) and return the same `COOLING_REQUIRED` refusal with an enabling tool.
