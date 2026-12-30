# Findings and fixes — milk-component / SCC farmer

Ranked Critical / High / Medium / Low. Every finding names an exact file/symbol
fix and a positive + negative regression scenario. Status reflects the current tree
(`source-verified`, 2026-12-29). Prior finding ids are carried forward where the
implementation notes name them (MC-01, MC-02, prior F-01 → MC-07).

No Critical finding was identified in this pass.

---

## MC-01 — resolved / not reproducible

**Sale path no longer clamps `milkTankTempC`; a warm tank reaches sale refusal.**

- Evidence (`source-verified`): `sellLivestockProduct`
  (`src/farmbench/tools/livestock/registry-livestock-sales.ts`) computes
  `const milkTank = bulkTankObservation(welfareHerds)` and passes
  `tankTempC: milkTankTempC` to `milkOutletBlock`. `headWeightedTankTempC`
  (`src/farmbench/engine/dairy-operations.ts`, docstring: "deliberately unclamped")
  feeds `bulkTankObservation`, so a warm herd cannot be averaged down at the sale
  gate; `dumpShare >= 1` returns `COOLER_FAILURE` and `4–9 C` applies the graded cut.
- Not re-reported as open. No runtime probe was run, so "not reproducible" is
  source-verified only.

## MC-02 — resolved

**Worker skill now reaches realised milk price.**

- Evidence (`source-verified`): `collectLivestock`
  (`src/farmbench/tools/livestock/registry-livestock.ts`) calls
  `milkComponentPricing({...components, scc, antibioticScreenPositive, skillFactor:
  workerSkillFactor(state, boundMilker)})`. `milkComponentPricing`
  (`src/farmbench/engine/dairy-operations.ts`) clamps the skill factor to
  `[0.5, 1.25]` and multiplies `settlement.netMultiplier`; `workerSkillFactor`
  (`src/farmbench/engine/workforce.ts`) is the persisted-seam authority, never a
  caller argument.
- Not re-reported as open.

## MC-07 — Low — open (prior F-01)

**`lactationCurveFraction` is exported but has no caller.**

- Evidence (`source-verified`): `src/farmbench/engine/dairy-operations.ts`
  declares `export function lactationCurveFraction`; an identifier search over
  `src/` finds only that declaration. The live lactation curve is
  `woodLactationYieldLbPerDay` through `dailyMilkKg` (used by
  `productUnitsPerHead`).
- **Fix (engine):** either delete `lactationCurveFraction` (and any re-export) or
  wire it to the live yield path as the single curve authority. Exact symbol:
  `src/farmbench/engine/dairy-operations.ts#lactationCurveFraction`.
- **Positive regression:** a unit test calls the surviving live curve helper and
  asserts `dailyMilkKg` at days 0/150/305 equals the Wood-curve baseline.
- **Negative regression:** a static `rg` test asserts no exported dairy helper has
  zero callers (or the helper is removed).

---

## MC-05 — High — open

**SCC dump ceiling is inconsistent between `collect` and settlement, making the calibrated 400–750k penalised band unreachable.**

- Evidence (`source-verified`):
  - `collectLivestock` (`src/farmbench/tools/livestock/registry-livestock.ts`)
    calls `milkAndBlock(..., { sccLimit: 400 })` (`sccApplied = (herd.scc ?? 100) +
    (parlorCalibrationOverdue ? 120 : 0)`).
  - `sellLivestockProduct`
    (`src/farmbench/tools/livestock/registry-livestock-sales.ts`) calls
    `milkAndBlock(..., { sccLimit: MILK_SCC_THRESHOLDS.limit })`
    (`src/farmbench/engine/dairy-operations.ts`: `limit: 750`), and
    `milkOutletBlock` → `sccPriceAdjustmentCentsPerCwt`
    (`src/farmbench/engine/calibrated-livestock.ts`) rejects only at
    `>= 750_000` cells/mL, penalises `350_000–500_000`, and premiums `<= 100_000`.
  - The `get_herd_status` and `milk_test` descriptions still say "SCC discount tiers
    200k/400k".
  - Consequence: milk at 401–749k is dumped whole at collect; a single parlor
    calibration lapse (+120 SCC) can push a healthy 290k herd past 400 into a full
    dump; the calibrated penalty band in `milkSettlementMultiplier` is dead for
    collected milk.
- **Fix (tools/engine):** in `collectLivestock`, replace `sccLimit: 400` with
  `MILK_SCC_THRESHOLDS.limit` (or a single named `MILK_COLLECT_SCC_LIMIT` written
  once in `dairy-operations.ts` and shared by collect, sale and `dairyPerCow`);
  remove the 400 default in `src/farmbench/engine/livestock-cohorts.ts#dairyPerCow`
  or make it read the shared constant; update the stale `200k/400k` text in
  `herdStatus` and `milkTest` descriptions. Exact symbols:
  `registry-livestock.ts#collectLivestock`, `dairy-operations.ts#MILK_SCC_THRESHOLDS`,
  `livestock-cohorts.ts#dairyPerCow`.
- **Positive regression:** a herd at SCC 450k collects and sells `OK` with the
  350–500k penalty (`milkSccDiscount ≈ 0.959`), and a herd at 760k returns
  `SCC_DUMPED` on both collect and sale.
- **Negative regression:** a herd at 400k exactly must not be dumped (it sits in the
  penalty band); a herd at 750k exactly must be rejected by the settlement gate.

## MC-06 — High — open

**Alternate milk outlets bypass the SCC and cold-chain gates.**

- Evidence (`source-verified`): `sellLivestockProduct` maps an `outlet` argument onto
  `MILK_ALTERNATE_OUTLETS` and still runs `milkOutletBlock`, so the `sell_product`
  route is gated. But the separate `donate` tool
  (`src/farmbench/tools/registry/community.ts`) and neighbour trade
  (`neighbourSaleBlock` in `src/farmbench/engine/community.ts`) gate a lot only with
  `lotConsumptionBlock` / `sharedOutletLotBlock`
  (`src/farmbench/engine/food-safety.ts`), which check holds, quarantine, residue
  and traceability — **not** `milkOutletBlock`'s SCC rejection or warm-tank dump.
  A milk lot collected clean can be donated after the tank warms or after herd SCC
  rises, without a quality gate.
- **Fix (engine):** route `productId === 'milk'` in `neighbourSaleBlock` (and the
  `donate` handler) through `milkOutletBlock` with the same persisted lot quality,
  `bulkTankObservation` temperature and `MILK_SCC_THRESHOLDS.limit`, or extract a
  shared `milkLotConsumptionBlock(lot, state)` used by both
  `sellLivestockProduct` and `neighbourSaleBlock`. Exact symbols:
  `src/farmbench/engine/community.ts#neighbourSaleBlock`,
  `src/farmbench/engine/dairy-operations.ts#milkOutletBlock`,
  `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`.
- **Positive regression:** donating a high-SCC (≥750k) or full-dump-warm milk lot is
  refused with `SCC_REJECTED`/`COOLER_FAILURE` and the donation standing does not
  move.
- **Negative regression:** donating a clean, cold, traceable milk lot still succeeds
  and pays its standing points.

## MC-03 — Medium — open

**Multiple dairy herds: collect gates the bound herd's `tankTempC`, sale gates the head-weighted tank average.**

- Evidence (`source-verified`): `collectLivestock` computes
  `const tankTempC = herd.tankTempC ?? 3;` and passes it to `milkAndBlock`.
  `sellLivestockProduct` computes `bulkTankObservation(welfareHerds)` =
  `headWeightedTankTempC` across **all** dairy herds
  (`src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC`) and gates on
  that average. With two herds at 3 C and 10 C, collect passes for the cold herd
  while sale refuses (or the reverse depending on head).
- **Fix (engine/tools):** make both stages call the same authority. Either gate
  collect on `bulkTankObservation([herd]).tankTempC` and carry that per-herd value
  onto the lot (e.g. `lot.collectedTankTempC`), or have sale gate on the max tank
  temperature rather than the head-weighted average. Exact symbols:
  `registry-livestock.ts#collectLivestock`,
  `registry-livestock-sales.ts#sellLivestockProduct`,
  `dairy-operations.ts#headWeightedTankTempC`.
- **Positive regression:** two dairy herds at 3 C and 10 C — collect from the 10 C
  herd must be refused (`COOLER_FAILURE`) on the same basis the sale refuses.
- **Negative regression:** two cold herds (3 C, 3 C) collect and sell `OK` with no
  dump share.

## MC-04 — Medium — open

**Bulk-tank capacity is a soft, off-by-one gate that ignores the incoming lot; no invariant bounds occupancy.**

- Evidence (`source-verified`): `collectLivestock`
  (`src/farmbench/tools/livestock/registry-livestock.ts`) computes
  `usedL = bulkTankOccupancyLitres(...)` then `if (usedL > tank.milkCapacityL)
  return TANK_FULL`. It does not add the incoming `milkUnitsToLitres(stockUnits)`
  (available as `data.requiredL`), so an 1900 L tank accepts an 800 L draw; and
  `usedL === capacity` passes. `finalizeHerdTick`
  (`src/farmbench/engine/livestock-tick.ts`) silently clamps held units to
  `BULK_TANK_CAPACITY_L` (2000 L) without a dump/loss posting. No invariant in
  `src/farmbench/engine/state/invariants-livestock.ts` bounds
  `bulkTankOccupancyLitres`.
- **Fix (tools/engine):** change the check to
  `if (usedL + requiredL > tank.milkCapacityL)` (and `>=` for exactly-full), and add
  a `assertLivestock` occupancy check against the bound tank's `milkCapacityL`; make
  the Night clamp post the same dump loss rather than discarding units silently.
  Exact symbols: `registry-livestock.ts#collectLivestock`,
  `invariants-livestock.ts#assertLivestock`,
  `livestock-tick.ts#finalizeHerdTick`.
- **Positive regression:** a 2000 L tank with 1900 L used refuses a 200 L draw with
  `TANK_FULL` (`requiredL` echoed), and a 100 L draw succeeds leaving 2000 L.
- **Negative regression:** after selling 500 L the same draw succeeds again, and the
  invariant never rejects a valid post-sale state.

## MC-13 — Medium — open

**`collect unit=kg` mints a kg milk lot that `sell_product` cannot settle.**

- Evidence (`source-verified`): with `unit: 'kg'`, `collectLivestock` sets
  `lotUnit = 'kg'` and `lotQuantity = round(stockUnits / LB_PER_KG)`. The sale path
  builds `inventoryUnit = product.base_price.unit` (`'lb'` for milk) and filters
  `lot.unit === inventoryUnit`, so the kg lot is invisible to the processor sale
  (`INSUFFICIENT_INVENTORY`). A persona that does not process dairy cannot recover
  value from it.
- **Fix (tools):** either reject `unit: 'kg'` for `milk` in `collectLivestock` (it
  is only a processing input), or make `sell_product` accept a kg milk lot by
  converting the requested quantity on the same `MILK_LB_PER_KG` authority. Exact
  symbols: `registry-livestock.ts#collectLivestock`,
  `registry-livestock-sales.ts#sellLivestockProduct`.
- **Positive regression:** collect `milk unit=kg` then `sell_product product=milk`
  for the matching lb-equivalent settles `OK` (if conversion is added), or collect
  returns `VALIDATION_ERROR` naming the default `lb` unit (if rejected).
- **Negative regression:** a default `unit=lb` collect continues to settle unchanged
  with the catalogue 19 c/lb base.

## MC-08 — Low — open

**Dairy cooler-capacity readouts bypass the effective cooler authority.**

- Evidence (`source-verified`): `herdStatus` (`registry/foundation.ts`) and
  `observe-views.ts` (HerdObservation dairy block) read
  `herd.cooler?.capacityCPerTick ?? 0`, whereas the tick and
  `get_dairy_status` use `coolerForHerdWithTank` (default `1.5`, tank condition ×
  thermostat factor, 0 when unserviceable). An unbound herd shows `0` capacity in
  `get_herd_status` while the tick uses 1.5; a bound degraded tank shows its base
  capacity rather than the effective value.
- **Fix (tools):** compute both readouts with `coolerForHerdWithTank` (year/day
  from clock, bound tank looked up) so they agree with `get_dairy_status`.
  Exact symbols: `registry/foundation.ts#herdStatus`,
  `observe-views.ts` (dairy observation builder),
  `dairy-operations.ts#coolerForHerdWithTank`.
- **Positive regression:** with no `herd.cooler` seam, both readouts report the
  default `1.5` (or the effective value) instead of `0`.
- **Negative regression:** a working bound tank at condition 100 and no lapsed
  thermostat still reports its full base capacity.

## MC-09 — Low — open

**`enterpriseAlerts` misses power-outage cooler failure.**

- Evidence (`source-verified`): `src/farmbench/engine/livestock.ts` sets
  `coolerFailure = isEventActive(state.events, 'cooler_failure', ticks) ||
  !powerAvailable(state)` for the tick, while
  `src/farmbench/engine/observe-alerts.ts#enterpriseAlerts` recomputes only the
  event. A power outage therefore warms the tank and dumps milk without the
  `WARM_TANK`/`COOLER_FAILURE` alert that the tick's own notice would raise.
- **Fix (engine):** add `|| !powerAvailable(state)` to the alert's `coolerFailure`
  (import `powerAvailable`), or export one shared helper for both call sites.
  Exact symbol: `observe-alerts.ts#enterpriseAlerts`.
- **Positive regression:** with the power down, the alert set includes
  `dairy:<id>:COOLER` with `enablingTool: manage_dairy`.
- **Negative regression:** with healthy power and no event, no cooler alert fires.

## MC-10 — Low — open

**`dry_off` and `set_milking` are live handler actions but absent from the advertised action vocabulary.**

- Evidence (`source-verified`): `HUSBANDRY_ACTION_HANDLERS` in
  `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` contains
  `dry_off: dryOffLivestock` and `set_milking: setMilkingLivestock`. Neither is in
  `MANAGE_LIVESTOCK_ACTIONS`
  (`src/farmbench/tools/livestock/registry-livestock.ts`) nor in the
  `manage_livestock` description in `registry-livestock.ts` / `livestock.ts`.
  Dispatch accepts them (action is a free string), but native discovery misses
  them; only the `dry_off` alert hints at the action.
- **Fix (tools):** add both to `MANAGE_LIVESTOCK_ACTIONS` and document them in the
  `manage_livestock` description (`dry_off` no args; `set_milking` takes
  `timesPerDay`/`times_per_day` 2|3).
  Exact symbol: `registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS`.
- **Positive regression:** the exported schema/description for `manage_livestock`
  lists `dry_off` and `set_milking` and `set_milking` with `timesPerDay`.
- **Negative regression:** an unknown action still returns `VALIDATION_ERROR`.

## MC-11 — Low — open

**`componentTestYearIndex`/`componentTestDay` are declared and read but never written.**

- Evidence (`source-verified`): the fields are declared in
  `src/farmbench/engine/state/herd-state.ts`, validated in
  `invariants-sensing-marketing-water.ts#assertDairySensingState`, and published by
  `observe-views.ts` as `milk.testedYearIndex`/`testedDay` — but no handler writes
  them (search finds only the declaration/read/invariant sites). The observation
  comment says "present only once tested", yet fat/protein are derived on every tick.
- **Fix (engine/tools):** stamp both fields in `runHealthDiagnostic` when
  `kind === 'scc'` (or in a dedicated milk-component test action), and correct the
  `HerdObservation.milk` comment.
  Exact symbol: `herd-health-programme.ts#runHealthDiagnostic`.
- **Positive regression:** after `run_herd_diagnostic kind=scc`, the observation
  carries `milk.testedYearIndex`/`testedDay` equal to the clock.
- **Negative regression:** a herd never tested keeps those fields absent.

## MC-12 — Low — open

**Night dump loss is valued at the Class III band minimum rather than the catalogue base.**

- Evidence (`source-verified`): `dumpedMilkLossCents`
  (`src/farmbench/engine/dairy-operations.ts`) uses
  `CALIBRATED_DAIRY.classIiiBaseCentsPerCwt.min` (`1750` c/cwt → ~17.5 c/lb for
  the loss), while collect and sale book milk at the catalogue
  `base_price` of `19 c/lb` (the band midpoint). A Night full dump therefore posts
  a loss ~8% below the book basis the same milk would have carried.
- **Fix (engine):** price the loss from the same authority the collect/sale path
  uses (the catalogue 19 c/lb or the band midpoint 1850 c/cwt), or document the
  conservative floor explicitly. Exact symbol:
  `dairy-operations.ts#dumpedMilkLossCents`.
- **Positive regression:** a full dump of 100 lb posts `100 × 19 = 1900` cents (or
  the documented midpoint value) to `losses`.
- **Negative regression:** a clean sale of the same 100 lb still books 1900c base
  plus the component multiplier.

## MC-15 — Medium — open

**The warm-tank dump share is applied twice — once to per-tick accrual and again at settlement.**

- Evidence (`source-verified`): `productUnitsPerHead`
  (`src/farmbench/engine/livestock-tick-helpers.ts`) multiplies the tick's milk by
  `(1 - tankDumpShareValue)` (and `advanceHerdForTick` returns 0 when
  `tankDumpShareValue >= 1`). `sellLivestockProduct`
  (`src/farmbench/tools/livestock/registry-livestock-sales.ts`) then multiplies
  `revenueCents` by `(1 - tankDumpShare)` again from the same temperature, in
  addition to `milkSpoilageShare`. At a sustained 6 C tank (share 0.4) the lot is
  realised at `0.6 × 0.6 = 0.36` of a cold-tank load rather than `0.6`, and the
  penalty scalars are not reconciled to the amount already dropped at collection.
- **Fix (engine/tools):** choose one authority: either stop scaling the accrual by
  `(1 - dumpShare)` and apply the graded dump once at settlement (recording the
  dumped quantity on the lot), or freeze the collection-time dump share on the lot
  and skip the sale-side re-application. Exact symbols:
  `livestock-tick-helpers.ts#productUnitsPerHead`,
  `registry-livestock-sales.ts#sellLivestockProduct`,
  `dairy-operations.ts#tankDumpShare`.
- **Positive regression:** a 6 C tank for one day should lose exactly the graded
  `0.4` share (not `0.64`), asserted through `productUnits` + sale revenue.
- **Negative regression:** a cold (≤4 C) tank keeps `dumpShare = 0` and the full
  sale revenue; a ≥9 C tank still zeroes milk and refuses the sale.

## MC-14 — Low — open

**`milk_test` is advertised with no livestock-domain prerequisite.**

- Evidence (`source-verified`): the `milk_test` entry in
  `src/farmbench/tools/registry/observability.ts#milkTest` has no `available`
  predicate and no `prerequisite`; unlike the herd-health tools it is not in
  `LIVESTOCK_ONLY_TOOLS` (`src/farmbench/tools/registry.ts`). It is therefore
  exposed on a crops-only farm and answers `UNKNOWN_ID`.
- **Fix (tools):** add `prerequisite: 'livestock'` and
  `available: (state) => state.livestock.some(h => h.speciesId === 'dairy_cow')`.
  Exact symbol: `registry/observability.ts#milkTest`.
- **Positive regression:** `milk_test` appears in `availableToolsForState` when a
  dairy herd exists and disappears when none does.
- **Negative regression:** a direct dispatcher call with no herd still returns
  `UNKNOWN_ID` rather than a harness error.

---

## Summary

| Id | Severity | Status | One-line |
|---|---|---|---|
| MC-01 | — | resolved / not reproducible | sale no longer clamps `milkTankTempC` |
| MC-02 | — | resolved | worker skill reaches milk price |
| MC-05 | High | open | collect dumps at 400 SCC vs calibrated 750 |
| MC-06 | High | open | alternate milk outlets skip SCC/temperature |
| MC-03 | Medium | open | multi-herd tank temperature authority split |
| MC-04 | Medium | open | tank capacity gate off-by-one / no incoming volume / no invariant |
| MC-13 | Medium | open | `unit=kg` milk lot not settleable via `sell_product` |
| MC-15 | Medium | open | warm-tank dump share applied twice (accrual + sale) |
| MC-07 | Low | open | `lactationCurveFraction` dead export |
| MC-08 | Low | open | cooler-capacity readouts bypass effective cooler |
| MC-09 | Low | open | alert misses power-outage cooler failure |
| MC-10 | Low | open | `dry_off`/`set_milking` absent from action enum |
| MC-11 | Low | open | component-test timestamp never written |
| MC-12 | Low | open | Night dump loss valued at band minimum |
| MC-14 | Low | open | `milk_test` lacks livestock prerequisite |
