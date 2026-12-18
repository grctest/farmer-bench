# Findings and fixes - milk components, SCC, grade and cold chain

Severity is ranked by impact on an AI agent trying to run a dairy enterprise for a 365-day season: **High** = the milk value story is wrong, dead or unreachable; **Medium** = a gate, quote or read disagrees with settlement; **Low** = dead helper, label or disclosure gap.

Every finding cites a file/symbol pair and its live-caller chain. Probe references are to the outputs recorded at the bottom of this file.

---

## High

### F-01 - Milk base price contradicts the calibrated Class III base (2.27x)

- **Evidence:** `src/farmbench/catalog/data/products/livestock.json` (`milk.base_price = 42 cents/lb`, note "$19/cwt anchor ~42c/lb") vs `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_DAIRY` (`classIiiBaseCentsPerCwt 1750-1950`, midpoint 1,850 = $18.50/cwt).
- **Chain:** `collectLivestock` -> `milkCollectValueCents(product.base_price, units)` -> inventory at 42c/lb. `sellLivestockProduct` -> `milkSettlementValueCents(baseRevenue, milkPricing.netMultiplier)` -> cash at 42c/lb. `livestock-tick.ts`/`registry/labor.ts` -> `dumpedMilkLossCents` -> `losses` at the calibrated ~17.5-19.5c/lb.
- **Effect:** all component and SCC adjustments are expressed in cents/cwt against 1,850 but multiplied into a 4,200-cent base, diluting every quality signal by 2.27x; the same milk is booked at 42c/lb when sold and ~18.5c/lb when dumped. A dairy-year profit number is not comparable to the published Class III economics.
- **Fix:** make `CALIBRATED_DAIRY.classIiiBaseCentsPerCwt` the single milk price authority. Either set `milk.base_price.amount_cents` to the midpoint converted to cents/lb (1850/100 = 18.5 -> 19) or derive the quote from `CALIBRATED_DAIRY` in `livestockProductBaseQuoteCents` (`registry-livestock-sales.ts`). Change `dumpedMilkLossCents` and `milkCollectValueCents` to read the same base. Add a `CALIBRATION_BANDS` entry for the milk price so the two cannot split again.

### F-02 - `milkSpoilageShare` cannot reduce any settled sale

- **Evidence:** `src/farmbench/engine/dairy-operations.ts#milkSpoilageShare` returns 0 when `tankTempC <= TANK_TEMP_SAFE_MAX_C` (4). `#milkAndBlock` returns `TEMPERATURE` when `!tankCoolingOk(tankTempC)` (> 4). In `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, `milkAndBlock` (line ~1008) runs before the spoilage computation (line ~1284) and returns on block.
- **Probe:** P2 - `milkSpoilageShare(5 C, 24 h) = 0.4`, but `milkAndBlock(SCC 100k, tankTempC 5) = saleBlocked TEMPERATURE`.
- **Additional defects in the input:** `daysUncollected` is measured from `Math.max(lastMilkOrdinals)` (the newest milking), not the sold lots' ages; and the whole block is skipped when `welfareHerds.length === 0`.
- **Fix:** in `sellLivestockProduct`, compute spoilage from the sold lots' collection stamps and cumulative warm hours and apply it before the hard temperature refusal (or replace the refusal with a partial-dump settlement). Base the hours on the oldest sold lot. Keep the loss in `milkSettlementValueCents` and report it in `data.milkSpoilageShare`.

### F-03 - `sell_product` disappears when the last herd leaves, stranding raw milk

- **Evidence:** `src/farmbench/tools/registry.ts#availableToolsForState` - `sell_product` is in `LIVESTOCK_ONLY_TOOLS` and, without `hasDomain(state,'livestock')`, is admitted only when `hasValueAddedInventory` (processed lots, lines or batches).
- **Probe:** P1 (`seed 1`) - opening farm `sell_product: true`; no herds + raw `milk` lot `sell_product: false`; no herds + `processed_cheese` lot `sell_product: true`.
- **Effect:** after a herd is sold or dies, collected milk cannot be sold at all; the same condition also skips SCC, dump share and spoilage in the sale handler.
- **Fix:** in `availableToolsForState`, admit `sell_product` when `state.inventory` has any lot whose product category is livestock (or explicitly `milk`/`honey_extracted`/...), not only processed/value-added inventory. Add a unit pin for "raw milk lot with no herd still exposes sell_product".

### F-05 - One head-weighted tank temperature labels every herd and gates every sale

- **Evidence:** `dairy-operations.ts#headWeightedTankTempC` / `#bulkTankObservation`; `observe.ts` `quality.dairyTanks` writes `tankTempC: bulkTank.tankTempC` into each herd row; `observe-views.ts` `parlourCrew` does the same; `sellLivestockProduct` gates on `bulkTankObservation(welfareHerds)`; `manage_dairy cool_tank` sets only the named herd's `tankTempC`.
- **Effect:** with two dairy herds, cooling one may not move the average below 4 C, so the paid action cannot unblock the sale; and the row an agent reads says every herd is at the same temperature.
- **Fix:** publish each herd's own `tankTempC` in `quality.dairyTanks` and `parlourCrew`; either gate the sale per source herd/lot or make `cool_tank`/`service_cooler` operate on all dairy herds (or accept a `herdId` list). Add an observation field for the aggregate with its own label.

---

## Medium

### F-06 - Two SCC authorities disagree: 400k hard block vs 750k calibrated rejection

- **Evidence:** `dairy-operations.ts#milkAndBlock` (`sccLimit = MILK_SCC_THRESHOLDS.limit` = 400) in collect and sale; `calibrated-livestock.ts#sccPriceAdjustmentCentsPerCwt` (`sccRejectCellsPerMl: 750_000`); `dairy-operations.ts#milkOutletBlock` (`SCC_REJECTED` branch).
- **Probe:** P2 - SCC 600k returns net 0.773 with `rejected: false`, while SCC 401k is blocked by `milkAndBlock`.
- **Effect:** the `SCC_REJECTED` branch is unreachable in the live path, the 500-750k band is unobserved, and the penalty ladder is non-monotone (350-500k = -75, 500-750k = 0).
- **Fix:** one ladder in `CALIBRATED_DAIRY`. Remove the 400k block from `milkAndBlock` (or set `MILK_SCC_THRESHOLDS.limit` to the calibrated reject), make `sccPriceAdjustmentCentsPerCwt` piecewise-linear and monotone, and pin `SCC 600 <= SCC 400`.

### F-07 - Clean-cow milking is unreachable during withdrawal

- **Evidence:** `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` calls `checkLivestockSaleAllowed(herd.id, herd.treatments, ticks)` (no `animalIds`) before the per-cow `saleGateForHerd(herd, treatments, ticks, rawIds)`; `livestock-health.ts#checkLivestockSaleAllowed` blocks on any outstanding course when `animalIds` is undefined.
- **Effect:** selecting clean cows cannot get milk from them while any treated cow is in withdrawal, contradicting the comment "a batch with mixed withdrawal is blocked until clean cows are selected".
- **Fix:** pass the selected `rawIds` (or the clean-cow ids) into the first check, or delete the first check and let `saleGateForHerd` own both herd and per-cow scoping.

### F-08 - Any treated dairy herd blocks every milk lot at sale

- **Evidence:** `registry-livestock-sales.ts#sellLivestockProduct` - `withdrawalActive = welfareHerds.some((herd) => !checkLivestockSaleAllowed(herd.id, herd.treatments, ticks).allowed)` where `welfareHerds` is every dairy herd, not the sold lots' source herds. Lot lineage exists (`origin.herdId`, `lotSourceHerdIds`) and `lotWithdrawalProbe` is already used for residue.
- **Fix:** scope the sale-side withdrawal to the source herd ids of the lots being sold (reuse `lotWithdrawalProbe`), and return the blocking herd/lot ids.

### F-09 - Milk quality is laundered through value-added processing

- **Evidence:** `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` sets `outputValueCents = consumedValueCents + costs` and stores the batch; `#finishedGoodPriceCentsPerKg` sells at `PROCESSING_LINES[kind].salePriceCentsPerKg`; `PROCESSING_LINES` has `butter`/`cheese` with `inputProductId: 'milk'`. The raw lot's `netPriceMultiplier` is never read.
- **Effect:** a 0.7-multiplier milk lot and a 1.25-multiplier lot make identically priced butter/cheese, so SCC/component penalties can be avoided by processing (within the 400k block).
- **Fix:** carry `netPriceMultiplier`, SCC and grade evidence onto `ProcessingBatchState`; scale the finished-good price by the batch multiplier (or the consumed value) and refuse a batch whose milk is beyond the calibrated reject.

### F-10 - Raw milk never ages, and collect book value ignores the persisted multiplier

- **Evidence:** no Night pass touches milk lots (`grep 'milk' src/farmbench/engine` - only dairy-operations, processing, genetics, chains, observation); `collectLivestock` books `milkCollectValueCents(base, units)` regardless of `milkPricing.netMultiplier`; `livestock-value.ts#livestockSaleBookValueEntries` only recognises the loss at sale.
- **Effect:** milk held warm for a year keeps full book value and NAV; a 0.7-multiplier lot shows full base value until sold, then a loss. The cold chain has no holding cost.
- **Fix:** add a Night milk-quality pass (shelf life, warm-hours accumulator, regrade/value write-down) or value the collected lot at `base * netMultiplier` and carry the remainder as a disclosed quality reserve. Reuse the egg cold-chain pattern (`species-husbandry.ts#advanceSpeciesChoresNight`).

### F-11 - The processor payable ceiling (1.25) is not applied in settlement

- **Evidence:** `dairy-operations.ts#milkOutletBlock` caps `payableMultiplier` at `ceiling = 1.25`; `sellLivestockProduct` settles with `milkPricing.netMultiplier` via `milkSettlementValueCents`, no cap.
- **Probe:** P3 - fat 5.0/protein 4.0/SCC 90: settlement 1.277, outlet payable 1.250; 1,000 lb at 42c pays 53,634 vs 52,500.
- **Fix:** clamp the settled multiplier by the same outlet ceiling (or remove the ceiling from the gate and document the real max).

### F-12 - Dairy product-spill cleanup has a phantom hint and two authorities

- **Evidence:** `dairy-operations.ts#createDairyProductSpill` emits `enablingTool: 'manage_livestock action=clean_spill'`; `MANAGE_LIVESTOCK_ACTIONS` (`registry-livestock.ts`) has no `clean_spill` (it has `clean_incident`). `manage_dairy clean_spill` (`animal-care.ts`) only reduces `herd.incident`; the lot `productSpill` stamp and quarantine are cleared only by `#cleanDairyProductSpill`, called from `machinery-system.ts` after a machine spill is cleaned.
- **Effect:** an agent follows the hint, pays CIP, and the milk lot stays quarantined; or calls a non-existent action.
- **Fix:** change the hint to the real recovery path (or to `manage_dairy action=clean_spill`), and make one authority clear both the herd incident and the lot stamp (e.g., `manage_dairy clean_spill` calls `cleanDairyProductSpill` for the matching source id).

### F-13 - Milk grade is a label with no settlement effect

- **Evidence:** `dairy-operations.ts#milkGrade` returns `{grade, multiplier, reasons}`; callers read only `.grade` (`milkOutletBlock`, `collectLivestock`, `sellLivestockProduct`). `MilkGradeResult.multiplier` has no reader. `sellLivestockProduct` sets `productGrade = null` for milk. `MILK_GRADE_RANK` is used only to pick the worst grade for display.
- **Probe:** P2 - grade `premium` at net 0.970; grade `standard` at net 0.949.
- **Fix:** either make grade settle (feed it into `milkSettlementMultiplier` as an explicit band) or rename it to a display band and document that the multiplier is the price. Publish the grade pre-sale.

---

## Low-medium

### F-04 - `holdsTarget` is computed at the current tank temperature, not the target

- **Evidence:** `src/farmbench/tools/registry/animal-care.ts#manage_dairy` computes `requiredCapacityCPerTick = requiredCoolerCapacityCPerTick(ambientC, tankTempC)` from the *current* tank temperature and reports `holdsTarget: cooler.capacityCPerTick >= requiredCapacityCPerTick`. `servicedCoolerCapacityCPerTick(ambientC)` correctly sizes a service at the 3 C target (`requiredCoolerCapacityCPerTick` default).
- **Effect:** a serviced 10 C tank with 2.4 capacity reports `holdsTarget: true` even though it will hold 10 C rather than 3 C; an agent can misread a warm tank as recovered. (The service itself is target-sized, so it does recover once the cooler out-removes passive gain as the tank cools.)
- **Fix:** compute `holdsTarget` with `requiredCoolerCapacityCPerTick(ambientC)` (target 3 C), and publish both `requiredAtTarget` and `requiredAtCurrentTemp` so the readout cannot be confused.

### F-14 - No pre-sale milk quote or grade in observation

- **Evidence:** `observe.ts#buildObservation` and `observe-views.ts` publish herd components, `parlourCrew.scc`, tank temp/dump share and holds, but no `milkGrade` or expected `netMultiplier`; the only full price read is the collect/sale response.
- **Fix:** add a persisted-settlement-input milk quote to the dairy herd detail and `get_dairy_status`, computed by the same `milkSettlementMultiplier` (fat/protein/SCC -> component, SCC discount, net).

### F-15 - Dead dairy helpers and dead component-test seam

- **Evidence:** `dairy-operations.ts#lactationCurveFraction` has zero callers (dailyMilkKg uses `woodLactationYieldLbPerDay`); `#dairyBootstrapPath` has zero callers and no tool; `livestock-depth.ts#lactationYieldPct`, `#milkPriceCents`, `#sccDiscountFactor` are barrel re-exports with no production caller (`livestock.ts`); `herd.componentTestYearIndex/Day` are read by `observe-views.ts` and validated by `invariants-sensing-marketing-water.ts` but never written.
- **Fix:** wire or delete each. If a component test is intended, add an action that writes the test stamps; otherwise remove the fields and the observation keys.

### F-16 - Continuous pounds are sold as integers

- **Evidence:** `sellLivestockProduct` requires `Number.isSafeInteger(quantity)`; milk lots are minted with fractional `stockUnits`; `markets.ts#sellSpotLot` explicitly allows fractional quantities for lb/kg/L. Fractional remainders also count in `bulkTankOccupancyLitres`.
- **Fix:** allow fractional quantities for continuous `inventoryUnit`s (`lb`, `kg`, `L`), matching `sellSpotLot`, and keep whole units for `head`/`dozen`/`bunch`.

### F-17 - No season-scale dairy evidence; the dairy driver only inspects

- **Evidence:** `runner/lifecycle-drivers.ts#runLifecycleDriver` maps `dairy_day_loop` to `runPhaseLoop` with only `manage_livestock inspect`; `scenario.ts` opening `LIVESTOCK` is one layer flock; `runner/scripted.ts#runScriptedFarmYear` is the crop-and-layer reference on which `docs/reference/scripted-year-baseline.json` is based (all three seeds unprofitable per `lat.md/validity-evidence.md`).
- **Fix:** add a dairy operations driver (buy lactating herd + parlor + tank, milk twice daily, service cooler, treat mastitis, sell weekly), commit a fixed-seed reference artifact with a NAV band, and extend the reference year with one dairy sale.

### F-18 - Processor standing moves but never prices milk

- **Evidence:** `sellLivestockProduct` -> `recordSaleReputation(state, 'processor', revenue)` writes standing; the `settledLotPriceCents` call in the same handler passes no reputation, and `buyerStanding`/`reputationPriceMultiplier` are not consulted. (Futures maintenance does read processor standing: `market-system.ts#futuresMaintenanceFloorCents`.)
- **Fix:** pass the resolved processor standing into the milk quote (as other channels do) or state in the sale result that milk is standing-neutral.

### F-19 - Blocked collect discards milk with no posted loss

- **Evidence:** `collectLivestock` on `milkAndBlock.saleBlocked` returns `decrementProductUnits(...)` without `dumpedMilkLossCents`; only the Night full-dump path (`livestock-tick.ts`) and the emergency cooler path (`registry/labor.ts`) post losses.
- **Fix:** post a priced disposal/loss (or a `MILK_DUMPED` notice with the foregone cents) on every blocked collect, reusing `dumpedMilkLossCents`.

### F-20 - Sale friction is posted outside the milk result

- **Evidence:** `markets.ts` `sell_product` handler calls `spotSaleFrictionCents(...)` after `sellLivestockProduct` and debits `marketing`/credits `cash`; the returned milk `revenueCents` excludes it.
- **Fix:** fold the friction into the sale result (or return it as a separate field) so the milk check reconciles from one response.

### F-21 - Alternate milk outlets settle like ordinary cash sales

- **Evidence:** `registry-livestock-sales.ts#sellLivestockProduct` resolves `milkOutlet` from `MILK_ALTERNATE_OUTLETS` (`donation`, `feed_diversion`, `custom_slaughter`, `insurance`, `salvage`, `collateral`) but only passes it to `milkOutletBlock` and the certification stage; the proceeds posting is the same `livestockSaleBookValueEntries` to cash (or receivables) for every outlet.
- **Effect:** `outlet: 'donation'` books cash; insurance, salvage and collateral pay the same sale price as a processor sale (capped at 1.0 instead of 1.25). The outlet label changes the multiplier ceiling, not the economics.
- **Fix:** give each alternate outlet its own settlement semantics (donation: non-cash, NAV-neutral disposal; insurance: indemnity from policy, not milk price; collateral: valuation only) or rename them to buyer channels and drop `donation`.

---

## Probes

All probes are fixed-input or fixed-seed, read-only, and were run with `bun -e` against the checked-out source. No test suite was run.

### P1 - fixed-seed registry probe (`seed: '1'`)

```
createRun({seed: '1'}) -> availableToolsForState(state, 'morning')
seed 1 opening herds layer:60
opening sell_product: true
no herds + raw milk lot sell_product: false
no herds + processed lot sell_product: true
```

### P2 - fixed-input dairy pricing probe

```
milkSettlementMultiplier / milkGrade:
fat 3.5 protein 3.0 scc 100 => component 0.949, sccDiscount 1.022, net 0.970, grade premium
fat 3.5 protein 3.0 scc 300 => component 0.949, sccDiscount 1.000, net 0.949, grade standard
fat 4.5 protein 3.4 scc 100 => component 1.127, sccDiscount 1.022, net 1.151, grade premium
fat 4.5 protein 3.4 scc 400 => component 1.127, sccDiscount 0.959, net 1.081, grade standard
fat 2.6 protein 2.5 scc 600 => component 0.773, sccDiscount 1.000, net 0.773, grade utility

milkSpoilageShare(5 C, 24 h) = 0.4 ; (4 C, 24 h) = 0 ; (9 C, 12 h) = 1
milkAndBlock(SCC 100k, tankTempC 5) = saleBlocked TEMPERATURE
milkAndBlock(SCC 401k, tankTempC 3) = saleBlocked SCC
42 c/lb = 4,200 c/cwt ; calibrated base = 1,850 c/cwt
```

### P3 - fixed-input payable ceiling probe

```
milkSettlementMultiplier(fat 5.0, protein 4.0, scc 90).netMultiplier = 1.277
milkOutletBlock(processor, same).payableMultiplier = 1.250
1,000 lb at 42 c/lb: settled 53,634 c ; outlet-capped 52,500 c
```
