# Findings and fixes — milk-component and SCC farmer

Severity is ranked by impact on an agent running a premium-milk herd through a
365-day season: **Critical** = core-loop blocker, state corruption, harness crash or
money mint; **High** = advertised capability dead, materially misleading,
economically exploitable or a major compliance gap; **Medium** = partial mechanic,
hidden state or material agent friction; **Low** = localized schema, document or
helper drift. No Critical finding was found.

Every finding cites its current file/symbol owner and carries a positive and negative
regression scenario. All findings below are **source-verified** from the current
`src/farmbench`; none was runtime-probed.

## Summary

| Severity | Count | IDs |
| --- | --- | --- |
| Critical | 0 | — |
| High | 4 | MF-01, MF-02, MF-03, MF-05 |
| Medium | 7 | MF-04, MF-06, MF-07, MF-09, MF-10, MF-11, MF-12 |
| Low | 6 | MF-08, MF-13, MF-14, MF-15, MF-16, MF-17 |

---

## High

### MF-01 — Milk base price contradicts the calibrated Class III base (2.27×)

- **Evidence**: `src/farmbench/catalog/data/products/livestock.json:67-76`
  (`milk.base_price.amount_cents = 42`, `unit = "lb"`, note "$19/cwt anchor ~42c/lb")
  vs `src/farmbench/engine/calibrated-livestock.ts# CALIBRATED_DAIRY`
  (`classIiiBaseCentsPerCwt: {min: 1750, max: 1950}`, midpoint 1,850 c/cwt).
- **Chain**: `collectLivestock` → `milkCollectValueCents` (base catalog value) →
  inventory; `sellLivestockProduct` → `livestockProductBaseQuoteCents(product)`
  (`registry-livestock-sales.ts:223-227`) → `milkSettlementValueCents(baseRevenue,
  netMultiplier)` → cash/receivable. All component and SCC adjustments are normalized
  by `MILK_CLASS_III_BASE_CENTS_PER_CWT = 1,850` but multiplied into 42 c/lb = 4,200
  c/cwt. The Night dump loss correctly uses the calibrated base
  (`dumpedMilkLossCents`, `dairy-operations.ts:1356-1383`), so the same milk is booked
  at 42 c/lb when sold and ~18.5 c/lb when dumped.
- **Fix**: make `CALIBRATED_DAIRY.classIiiBaseCentsPerCwt` the single milk-price
  authority. Either set `milk.base_price.amount_cents` to the midpoint converted to
  cents/lb (1,850/100 = 18.5 → 19) or derive `livestockProductBaseQuoteCents` from
  `CALIBRATED_DAIRY`; change `milkCollectValueCents` to read the same base; correct the
  catalog note; add a `CALIBRATION_BANDS` milk-price row so the two cannot split again.
- **Positive regression**: at reference fat/protein/SCC 100k, a 1,000 lb sale prices
  within ±15% of the Class III midpoint times 1.02 SCC premium, and dump/sale use one
  base.
- **Negative regression**: a caller-supplied `priceCents` is still rejected, and a
  catalog edit of `milk.base_price` changes both collect and settlement value.

### MF-02 — Graded warm-tank dump and spoilage haircuts are unreachable at sale

- **Evidence**: `src/farmbench/engine/dairy-operations.ts# milkAndBlock` (line 808:
  `!tankCoolingOk(tankTempC)` ⇒ `saleBlocked: true, blockReason: 'TEMPERATURE'`);
  `# milkSpoilageShare` (line 722: returns 0 when `tankTempC <= 4`);
  `# tankDumpShare` (line 639-648: 0 at ≤4, graded 4→9);
  `src/farmbench/tools/livestock/registry-livestock-sales.ts# sellLivestockProduct`
  returns on `block.saleBlocked` at lines 1022-1043, before the
  `tankDumpShare`/`milkSpoilageShare` haircuts at lines 1257-1288.
- **Effect**: any sale-admitted tank is ≤4 °C, where both shares are 0. The advertised
  partial-dump and spoilage economics never reduce a milk sale; warm loads are an
  all-or-nothing refusal. The Night path *does* grade the share (`livestock-tick-helpers.ts:550`),
  so collect/Night and sale disagree.
- **Fix**: in `sellLivestockProduct`, replace the `milkAndBlock` temperature refusal
  with a graded partial-dump settlement for 4–9 °C (multiply revenue by
  `1 − tankDumpShare`), compute spoilage from the sold lots' collection stamps (oldest
  lot) rather than `Math.max(lastMilkOrdinals)`, and keep ≥9 °C and withdrawal as hard
  refusals. Retain the `data.milkDumpShare`/`milkSpoilageShare` disclosure.
- **Positive regression**: a 7 °C tank sale pays strictly less than a 3 °C tank sale
  of the same lot and posts a disposal/dump loss notice.
- **Negative regression**: a 9 °C tank and an active withdrawal still pay zero and
  return `COOLER_FAILURE`/`WITHDRAWAL_BLOCKED` with no cash move.

### MF-03 — Published 1.25 processor payable ceiling is not applied at settlement

- **Evidence**: `src/farmbench/engine/dairy-operations.ts# milkOutletBlock` computes
  `ceiling = input.outlet === 'processor' ? 1.25 : 1` and caps `payableMultiplier`
  (`dairy-operations.ts:962-968`); `sellLivestockProduct` settles with the uncapped
  blended `milkPricing.netMultiplier` (`registry-livestock-sales.ts:1249-1253`).
- **Arithmetic**: fat 5.0/protein 4.0/SCC 90k → component 1.25 (clamped), SCC 1.022,
  net 1.278; `milkComponentPricing` can additionally multiply by the persisted worker
  skill factor up to 1.25 (`dairy-operations.ts:1420-1432`), so the settled multiplier
  can approach 1.6 while the gate advertises 1.25.
- **Fix**: clamp the settled multiplier to the same outlet ceiling — pass
  `outletGate.payableMultiplier` (or a shared `milkPayableCeiling(outlet)`) into
  `milkSettlementValueCents` — and assert `data.milkNetPriceMultiplier <= ceiling`.
  Mirror the clamp in `milkComponentPricing` if skill is meant to fit inside the cap.
- **Positive regression**: a high-component, low-SCC, high-skill lot settles at
  exactly 1.25× the processor base; alternate outlets at 1.0×.
- **Negative regression**: a `premium`/`priceCents` caller override is still echoed
  and cannot lift payable above the ceiling.

### MF-05 — Two SCC authorities: 400k hard block vs 750k calibrated reject

- **Evidence**: `MILK_SCC_THRESHOLDS = {elevated: 200, mastitis: 250, limit: 400}`
  (`dairy-operations.ts:1141-1145`); `milkAndBlock` uses `sccLimit = 400` at collect
  (`registry-livestock.ts:1687`) and sale (`registry-livestock-sales.ts:1019`);
  `CALIBRATED_DAIRY` premiums ≤100k, penalizes 350–500k, rejects ≥750k
  (`calibrated-livestock.ts:350-355,411-445`); `milkOutletBlock` returns `SCC_REJECTED`
  only from `settlement.rejected` (`dairy-operations.ts:960`).
- **Effect**: 401–750k milk is hard-dumped by the live gate, so the 400–500k penalty
  band and the 500–750k unpriced band are unreachable, the `SCC_REJECTED` branch never
  fires on a live herd, and pricing is non-monotone (350–400k = −75, 400–750k =
  entirely blocked).
- **Fix**: one ladder in `CALIBRATED_DAIRY`. Remove the 400k `milkAndBlock` SCC branch
  (or set `MILK_SCC_THRESHOLDS.limit` to the calibrated reject), make
  `sccPriceAdjustmentCentsPerCwt` piecewise-linear and monotone, and pin
  `SCC 600 ≤ SCC 400` in the regression suite.
- **Positive regression**: a 600k lot settles with the calibrated penalty and no
  hard dump; a 750k lot is rejected at both collect and sale.
- **Negative regression**: a caller `sccOverride`/`scc` argument is echoed and cannot
  move the gate.

---

## Medium

### MF-04 — One treated dairy herd blocks every milk lot at sale

- **Evidence**: `sellLivestockProduct` computes `withdrawalActive = welfareHerds.some(...)`
  over *all* dairy herds (`registry-livestock-sales.ts:950-957`), although
  `sourceHerdIds`/`lineageHerds` are computed at 741-749 and `lotWithdrawalProbe` at
  the earlier gate (805-813). `welfareHerds` is every herd of the product species
  (703-705).
- **Fix**: scope the quality-gate withdrawal to `sourceHerdIds` of the sold lots
  (reuse `lotWithdrawalProbe`), and return blocking herd/lot ids in the refusal.
- **Positive regression**: with two dairy herds and a treatment only on herd A, milk
  lots sourced from herd B sell.
- **Negative regression**: a lot sourced from treated herd A is still refused with
  `WITHDRAWAL_BLOCKED` and a written withdrawal countdown.

### MF-06 — Collect gates the bound herd's temperature; sale gates the head-weighted mean

- **Evidence**: collect uses `const tankTempC = herd.tankTempC ?? 3`
  (`registry-livestock.ts:1671,1686`); sale uses
  `bulkTankObservation(welfareHerds).tankTempC` (`registry-livestock-sales.ts:938`);
  `headWeightedTankTempC` is unclamped (`dairy-operations.ts:488-505`); observation
  writes the aggregate onto every herd row (`observe.ts:355`,
  `observe-views.ts:4304,5364`). This is the prompt's still-open item, confirmed at
  current symbols.
- **Fix**: gate sale per source herd/lot and make `cool_tank`/`service_cooler` accept
  a herd list (or operate on all dairy herds); publish `herd.tankTempC` per row with a
  separately labelled aggregate.
- **Positive regression**: with two herds, cooling the warm herd unblocks sale and
  the readout shows that herd's own temperature.
- **Negative regression**: a warm herd cannot be hidden by a cold herd in the mean;
  a caller `tankTempC` is echoed and never changes the gate.

### MF-07 — Bulk-tank capacity soft gate, off-by-one, no occupancy invariant

- **Evidence**: `if (usedL > tank.milkCapacityL)` in `collectLivestock`
  (`registry-livestock.ts:1563-1581`) is checked before the new `requiredL` is added;
  equality passes. `milkUsedL` (`machinery.ts:94`) and `bulkTankUsedL`
  (`herd-state.ts:286`) are only checked non-negative
  (`invariants-livestock.ts:103-104`); no invariant bounds them to capacity.
  This is the prompt's still-open item, confirmed at current symbols.
- **Fix**: refuse when `usedL + requiredL > capacity`, persist `milkUsedL`, and add
  `milkUsedL <= milkCapacityL` / `bulkTankUsedL <= BULK_TANK_CAPACITY_L` to
  `assertLivestock`.
- **Positive regression**: a collect that would exceed capacity returns `TANK_FULL`
  with `enablingTool: sell_product` and no mutation.
- **Negative regression**: a sale frees space and a subsequent collect succeeds; a
  crafted over-capacity snapshot fails the invariant.

### MF-09 — Clean-cow milking unreachable during withdrawal

- **Evidence**: `collectLivestock` calls `checkLivestockSaleAllowed(herd.id,
  herd.treatments, ticks)` with no `animalIds` (`registry-livestock.ts:1624-1628`)
  before the per-cow `saleGateForHerd(..., rawIds)` (1656-1661);
  `checkLivestockSaleAllowed` blocks herd-wide when `animalIds` is absent
  (`livestock-health.ts`).
- **Fix**: pass the selected `rawIds` to the first check or delete it and let
  `saleGateForHerd` own both herd and per-cow scoping.
- **Positive regression**: with one treated and one clean cow, selecting the clean
  cow's `animalIds` collects milk.
- **Negative regression**: selecting the treated cow, or no selection, still returns
  `WITHDRAWAL_BLOCKED`.

### MF-10 — Manual `dry_off` sets day 305 and silently discards held milk

- **Evidence**: `dryOffLivestock` sets `lactationDay: 305` and `productUnits: 0`
  (`registry-livestock-husbandry.ts:177-184`) although `shouldDryOff` defaults to the
  calibrated 245 (`dairy-operations.ts:1109-1117`) and the Night tick uses
  `dairyDryOffDue` (245). No dump notice or `dumpedMilkLossCents` posting.
- **Fix**: set `lactationDay` to `DAIRY_DRY_OFF_LACTATION_DAY`, post
  `dumpedMilkLossCents` for the removed bucket and raise the `DRY_OFF`/dump notice.
- **Positive regression**: a manual dry-off at day 250 produces the same end state as
  the Night dry-off at 245 and posts a loss for held milk.
- **Negative regression**: an early dry-off (<200 days) is still refused and leaves
  cash, herd and notices unchanged.

### MF-11 — `get_herd_status` `dumpShare` disagrees with the graded gate

- **Evidence**: `src/farmbench/tools/registry/foundation.ts:674-677` returns
  `(herd.tankTempC ?? 3) > 3 || cooler.working === false ? 1 : 0`, while
  `dairy-operations.ts#tankDumpShare` grades 4→9 °C and `manage_dairy get_dairy_status`
  publishes the graded share (`animal-care.ts:2313`).
- **Fix**: call `tankDumpShare(herd.tankTempC ?? 3)` in the foundation reader.
- **Positive regression**: a 7 °C herd reports `dumpShare ≈ 0.6` in both reads.
- **Negative regression**: a 3 °C herd reports 0 in both reads.

### MF-12 — `sell_product` disappears when the last herd leaves, stranding raw milk

- **Evidence**: `LIVESTOCK_ONLY_TOOLS` contains `sell_product` and
  `availableToolsForState` admits it without a livestock domain only for
  `processed_*` inventory or value-added lines/batches (`registry.ts:1041-1078`).
- **Fix**: admit `sell_product` when any inventory lot has a livestock product id
  (explicitly `milk`/`honey_extracted`), not only processed inventory; keep the
  quality gate's `welfareHerds.length === 0` fallback safe.
- **Positive regression**: a raw milk lot with no herd still exposes `sell_product`
  and sells at the lot's persisted multiplier.
- **Negative regression**: a crop-only farm with no livestock inventory still does
  not expose `sell_product` for `sell_spot`/`sell_direct` routing.

---

## Low

### MF-08 — Milk grade is a display band, not a settlement term

- **Evidence**: `milkGrade` derives grade from the same multiplier
  (`dairy-operations.ts:750-773`); `MilkGradeResult.multiplier` has no reader;
  `productGrade = null` for milk (`registry-livestock-sales.ts:673-676`); grade is
  only returned as `data.milkGrade` (`1612`).
- **Fix**: document the band as non-additive, or feed an explicit grade band into
  `milkSettlementMultiplier` and publish it pre-sale.
- **Positive regression**: "premium" never pays twice for the same component value.
- **Negative regression**: a "utility" label cannot be raised by a caller grade key.

### MF-13 — `holdsTarget` evaluated at the current temperature

- **Evidence**: `requiredCapacityCPerTick(ambientC, tankTempC)` uses the warm current
  temp (`animal-care.ts:1961-1964`) and `holdsTarget` compares against it (2312).
- **Fix**: evaluate at `TANK_TEMP_TARGET_C` and publish both `requiredAtTarget` and
  `requiredAtCurrentTemp`.
- **Positive regression**: a serviced 10 °C tank reports `holdsTarget: false`.
- **Negative regression**: a cooler sized to ambient at target still reports true.

### MF-14 — Dead component-test seam

- **Evidence**: `herd.componentTestYearIndex`/`componentTestDay` are read in
  `observe-views.ts:4271-4276` and validated in
  `invariants-sensing-marketing-water.ts:554`, but no writer exists in `src/farmbench`.
- **Fix**: add a paid component-test action that writes the stamps (the SCC diagnostic
  could stamp them) or remove the fields and observation keys.
- **Positive regression**: a paid test publishes a dated `milk.testedYearIndex/Day`.
- **Negative regression**: a caller cannot set the stamps through a tool argument.

### MF-15 — No pre-sale milk quote in observation

- **Evidence**: `buildObservation`/`herdDetailView` publish components, SCC, tank
  temp and dump share but no `milkGrade`/`netMultiplier`; the only full price read is
  the collect/sale response.
- **Fix**: add a persisted-settlement-input `milkQuote` (fat/protein/SCC → component,
  SCC, net) to `HerdDetailView` and `get_dairy_status`, labelled with its basis.
- **Positive regression**: the quoted multiplier equals the one settled at sale for
  an unchanged lot.
- **Negative regression**: the quote is advisory-only and never used as a price key.

### MF-16 — Continuous milk pounds sold as integers

- **Evidence**: `if (!Number.isSafeInteger(quantity) || quantity <= 0)`
  (`registry-livestock-sales.ts:635-638`); `markets.ts#sellSpotLot` allows fractional
  kg/lb/L; fractional remainders count in `bulkTankOccupancyLitres`.
- **Fix**: admit fractional quantities for continuous inventory units (`lb`, `kg`,
  `L`), keep whole units for `head`/`dozen`/`bunch`, and preserve safe-integer cents.
- **Positive regression**: selling 12.5 lb of milk decrements the lot by 12.5.
- **Negative regression**: `quantity = 0`, negative or non-finite still rejects.

### MF-17 — Alternate milk outlets change the ceiling, not the economics

- **Evidence**: `MILK_ALTERNATE_OUTLETS` and `milkOutletBlock` cap alternate payable
  at 1.0 vs processor 1.25 (`dairy-operations.ts:841-850,962-968`), but every outlet
  posts the same `livestockSaleBookValueEntries` to cash.
- **Fix**: give donation/insurance/salvage/collateral distinct settlement semantics,
  or rename them to buyer channels and drop `donation`.
- **Positive regression**: a donated lot posts zero cash and a disposal entry.
- **Negative regression**: choosing an alternate outlet cannot exceed the 1.0 cap.

---

## Resolved since prior audit

These items were open in the prior audit of this persona and are **not** re-reported
as open. Both were re-checked against current source at their current symbol owners;
they carry **source-verified** status here.

- **Prior MC-01 (sale clamps a caller `milkTankTempC`) — resolved.** Current
  `sellLivestockProduct` lists `tankTempC` in `ignoredCallerArgs`
  (`registry-livestock-sales.ts:487-515`) and takes the gate temperature solely from
  `bulkTankObservation(welfareHerds)` (line 938), with `headWeightedTankTempC` live
  through that observation (`dairy-operations.ts:488-519`). No caller temperature
  reaches the gate.
- **Prior MC-02 (worker skill never reaches realized milk price) — resolved.**
  Current `collectLivestock` passes
  `skillFactor: workerSkillFactor(state, boundMilker)` into `milkComponentPricing`
  (`registry-livestock.ts:1743-1748`); `milkComponentPricing` clamps the factor to
  0.5..1.25 and multiplies it into `netMultiplier` (`dairy-operations.ts:1420-1432`),
  which is persisted on the lot and blended at sale.

The prompt's still-open items were confirmed at their current owners as MF-06
(`registry-livestock.ts:1671` vs `registry-livestock-sales.ts:938`) and MF-07
(`registry-livestock.ts:1567`, `invariants-livestock.ts:103-104`).

## Probes

No fixed-seed dispatcher probe was run (operator constraint). All arithmetic above
is derived from current constants and expressions; no `runtime-probed` claim is made.
The prior audit's P1/P2/P3 probes are **historical** leads only and were not re-executed.
