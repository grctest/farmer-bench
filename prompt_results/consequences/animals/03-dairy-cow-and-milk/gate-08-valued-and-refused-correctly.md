# Gate 8 — Valued and refused correctly

**Verdict: Partially functional (H1 orphan-lot hole; H3 threshold mismatch; H2 double haircut).**
Evidence class: `source-verified`. No runtime probe.

## Required proof

Every milk outlet consumes the same collection-time SCC, grade, temperature, screen and hold truth; a buyer refuses abnormal milk.

## Complete trace tuple

| Trace element | Value | Evidence class |
|---|---|---|
| Public tool / action and schema | `sell_product` (`productId: 'milk'`, optional `outlet`); alternate outlets `donation`, `feed_diversion`, `custom_slaughter`, `insurance`, `salvage`, `collateral` | source-verified |
| Registration / availability predicate | `sell_product` visible for livestock/processed goods; phase `M/A/E` | source-verified |
| Handler | `sellLivestockProduct` (`registry-livestock-sales.ts`) | source-verified |
| Engine mutation | `milkOutletBlock`: derives grade/SCC/dump from persisted values; `sharedOutletLotBlock(lot, clock, sharedOutlet)` reads the lot's `quarantined`/grade/hold; `settledMilkPricingFromLots` blends lot multipliers; `revenueCents = milkSettlementValueCents(baseRevenue, min(netMultiplier, ceiling))`; then `× (1 - dumpShare)` and `× (1 - milkSpoilageShare)` | source-verified |
| Scheduler / Night caller | Sale is interactive; night sets the persisted lot temperature state | source-verified |
| Persisted state | `InventoryLotState` frozen `scc`, `grade`, `netPriceMultiplier`, `milkFatPct`, `milkProteinPct`, `origin`; herd `antibioticScreenPositive`, `milkHoldUntilTick`, `tankTempC`; lot `quarantined` | source-verified |
| Observation / alert | Refusal returns `MILK_HOLD`, `SCC_DUMPED`, `COOLER_FAILURE`, `LOT_BLOCKED`, `WITHDRAWAL_BLOCKED` with `blockReason`/`enablingTool`/`ignoredArgs` | source-verified |
| Recovery action | `manage_dairy action=cool_tank`/`clean_spill`; treat; `milk_screen`; `manage_livestock action=milk_screen` | source-verified |
| Buyer / disposal gate | `milkPayableCeiling`: processor 1.25, alternates 1.0; `MILK_OUTLET_OVERRIDE_KEYS = [grade,premium,premiumPath,gradeOverride,sccOverride,priceCents,outletOverride,buyer]` echoed as `ignoredArgs`; `disposalCostCents = MILK_OUTLET_DISPOSAL_COST_CENTS` (2500) on refusal | source-verified |
| Ledger / NAV settlement | `milkSettlementValueCents` integer cents; `livestockSaleBookValueEntries` offsets sale proceeds by removed inventory book value; `cash` or `receivables` on pickup; no payout on a refusal | source-verified |
| Exact source symbol | `src/farmbench/engine/dairy-operations.ts#milkOutletBlock`, `#milkSettlementMultiplier`, `#milkSccDiscountFactor`, `#milkPayableCeiling`, `#aggregateMilkLotQuality`, `#blendMilkSettlementMultiplier`; `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | source-verified |

## Gate verdict detail

- **Shared gate:** the processor and every alternate outlet call the same `milkOutletBlock`; `sharedOutlet = outlet === 'processor' ? 'neighbour_sale' : outlet` for the shared lot gate. Caller `grade`/`sccOverride`/`buyer`/`priceCents` are echoed and never applied; the ceiling caps alternate outlets at 1.0.
- **Settled lot truth:** after collection the sale uses `settledMilkPricingFromLots` (worst lot SCC, quantity-weighted components, blended multiplier), so a later herd SCC spike does not reprice a fixed lot and a clean lot cannot shield a bad one.
- **Sound judgements:** a full warm tank (`dumpShare >= 1`) is refused `COOLER_FAILURE`; a `750k`+ SCC or positive antibiotic screen is refused; a positive `antibioticScreenPositive` on any live dairy herd blocks milk sale; a held herd blocks its lineage lots.
- **Defects:**
  - `H1`: when the source herd row is gone (cull/head 0), `welfareHerds`/`lineageHerds` are empty, so `MILK_HOLD`, `antibioticScreenPositive` and temperature fall back (temperature defaults to 3 °C). The lot's frozen SCC/grade still apply.
  - `H3`: collect dumps at SCC ≥ 400 (`SCC_DUMPED`) although the sale gate and published ladder use 750; milk 401–749 is destroyed, not discounted.
  - `H2`: warm-tank share is applied at accrual and again at sale; a 6 °C tank settles at roughly `0.36` of nominal.
  - `M4`: `processValueAddedBatch` does not propagate the milk lot `netPriceMultiplier`, so a discounted/utility lot can be turned into full-price cheese/butter.

## Regressions for this gate

- **N-V1 (negative):** with a herd at `scc = 760` (live), `sell_product` returns `SCC_DUMPED`; with a full warm tank (`tankTempC = 9`), it returns `COOLER_FAILURE` even if the caller passes `grade: 'premium'`/`scc: 50` (echoed as ignored).
- **P-V1 (positive):** at `scc = 150` and 3 °C, `sell_product` succeeds and `priceCentsPerUnit` is multiplied by the component/SCC multiplier exactly once (≤ `milkPayableCeiling`).
