# Findings and fixes

Re-derived on 2026-12-28 from current `src/` for
`prompts/consequences/equipment/12-farm-structures-fuel-and-energy.md`.
Evidence class: **source-verified** only (no runtime probe). Findings are ordered by severity.
No source, test, catalog, config or `lat.md` file was modified.

## Resolved since prior audit

The prior report was a shallow symbol-presence check. Its five findings were not behavioural gaps;
each is re-classified here with current evidence:

| Prior id | Prior claim | Current status | Evidence |
|---|---|---|---|
| F-01 | `scenario.ts#STRUCTURES` not exported | **Resolved — not a defect.** Module-local `const STRUCTURES: StructureState[]` read by `buildStartingState`; no external caller required. | `scenario.ts:111,779` |
| F-02 | `machinery-logistics.ts#scheduleFuelDelivery` not exported | **Resolved — not a defect.** Module-local helper called by `refuelToolEntry` and `orderYardFuel`. | `machinery-logistics.ts:1127,1250,1385` |
| F-03 | `scenario.ts#OPENING_DIESEL_LOT` not exported | **Resolved — not a defect.** Module-local const seeded into `INVENTORY`. | `scenario.ts:68,181` |
| F-04 | `machinery-system.ts#rollMachineFireIgnition` not exported | **Resolved — not a defect.** Module-local Night helper invoked from the machinery Night pass (`machinery-system.ts:315`). | `machinery-system.ts:315,1764` |
| F-05 | `repairStructureToolEntries` has no src caller | **Resolved — not a gap.** Test-facing filtered export exercised by `tests/unit/entity-readiness/equipment-greenhouse.test.ts` and `equipment-corn-header-8row.test.ts`; the live tool is the fuller `repairToolEntries`. | `machinery-repair.ts:742`; tests above |

The previously presumed-absent fuel-tank leak, machine fire and greenhouse fault paths are present
in current source and are **not** re-asserted as gaps:
`applyYardTankLeak` → `tankLeakLossLitres` → `fuelTankLeakSettlement` → `postFuelTankLeakCostOnce`;
`rollMachineFireIgnition` → `applyMachineFireDamage` → `settleMachineFireLoss` →
`settleMachineFireCleanup`; and `advanceGreenhouseNight` fault/residual path.

---

## F-01 — High — `perimeter_fence` structure is never read by any caller

- **Where:** `src/farmbench/engine/scenario.ts:154` (opening `perimeter_fence`, 40 ac, condition 60,
  400,000c) is the only occurrence of `perimeter_fence` in `src/`.
- **Caller chain:** none. `predationRisk` (`src/farmbench/engine/predation.ts:376`) reads only
  predation controls, guardian herds, carcass disposal, bedding and hygiene. `isFenceDown`
  (`predation.ts`/`housing.ts`) reads `paddock.fenceOk`, a separate paddock seam.
- **Persisted before/after:** the fence structure wears (`structure-wear-night.ts`) and its
  `resaleValueCents` / `structureConditionCents` NAV bucket moves, but no livestock, predation,
  escape or compliance state changes. A fenced 40-acre perimeter at condition 0 has identical
  `predationRisk` to condition 100.
- **Ledger/NAV effect:** none beyond generic structure write-down.
- **Severity:** High (the prompt names a failed enclosure → escape/predation/compliance chain).
- **Exact fix:**
  - Add `perimeterFenceConditionFactor(state)` in `src/farmbench/engine/infrastructure-assets.ts`
    deriving a 0..1 factor from the `perimeter_fence` structure (using the published
    `STRUCTURE_FAILED_CONDITION_PCT`).
  - Multiply the `predationRisk` probability in `src/farmbench/engine/predation.ts#predationRisk`
    by `(2 - factor)` (or add a bounded escape risk term) and raise a `FENCE_INTEGRITY_DEGRADED`
    notice naming `repair_structure` when the factor falls below a published threshold.
  - Wire `perimeter_fence` into the `isFenceDown` paddock gate (or a new perimeter gate) in
    `src/farmbench/tools/registry/housing.ts`.
- **Positive regression:** with `perimeter_fence.condition = 10`, `predationRisk` and the fence
  gate increase vs. condition 100 on the same seed; a `repair_structure` back to 100 restores the
  baseline risk (asserted via a unit test, not run here).
- **Negative regression:** setting `perimeter_fence.condition = 0` must NOT be silently treated as
  intact; `predationRisk` must not fall below the intact control.

## F-02 — High — no live writer creates a contaminated diesel lot; `stampMachineFuelQuality` has zero callers

- **Where:** `src/farmbench/engine/fuel-pricing.ts:103` (`fuelLotExitGate` contamination branch) and
  `src/farmbench/engine/machinery.ts:2350` (`stampMachineFuelQuality`).
  `fuelContaminationPct`/`fuelQualityStamp` appear only in `scenario.ts:76-77` (opening clean
  `L-001`) and the pricing/machinery declarations.
- **Caller chain:** `fuelLotOutletGate` is called from sale (`market-channels.ts:718`), collateral
  (`lender.ts:219`) and insurance (`insurance.ts:112`); `fuelLotExitGate` is called from `refuel`
  (`machinery-logistics.ts:1010`). All correct, but the contamination branch has no live producer.
- **Persisted before/after:** a diesel lot can only be `fuelGrade:'summer'|'winter'` and
  `fuelQualityStamp:'clean'`. No event, leak, delivery or machine path ever sets
  `fuelContaminationPct > 0` or `fuelQualityStamp:'contaminated'`.
- **Ledger/NAV effect:** the entire contamination cascade (refusal on sale/burn/collateral/hire/
  feed/insurance, contamination spread to machines, worker exposure) is unreachable from live play.
- **Severity:** High (a named mandatory failure class: contamination).
- **Exact fix:**
  - Emit contamination from a reachable source, e.g. in `applyYardTankLeak` set
    `fuelQualityStamp:'contaminated'`, `fuelContaminationPct = bounded(...)`, and run the same
    stamp when a delivery arrives to a failed tank; or add a `fuel_contamination` shock.
  - Call `stampMachineFuelQuality(machine, grade, contaminationPct)` inside the `refuel` handler
    (`machinery-logistics.ts`) from the drawn lot's persisted quality so `fuelQualityUpliftPct`
    (`machinery.ts:2334`) actually reaches burn/wear/quote.
  - Have the leak cleanup post a `FUEL_CONTAMINATION` notice with `enablingTool: 'get_inventory'`.
- **Positive regression:** after a simulated leak/contamination event, `fuelLotExitGate` returns
  `FUEL_CONTAMINATED` for sale/burn/collateral/insurance, `stampMachineFuelQuality` persists on
  the refuelled machine, and `fuelQualityUpliftPct` > 0.
- **Negative regression:** a clean delivered lot must still return `allowed:true` and
  `fuelQualityUpliftPct === 0`; a clean lot must not be refused after a contamination event on a
  different lot.

## F-03 — Medium — `water_system` structure condition only gates supply at 0

- **Where:** `src/farmbench/engine/water-operations.ts#waterSystemStatus` (274). `supplyL` is
  `structure === undefined || failed ? 0 : reserve * (1-freezeFraction) * serviceFactor`, where
  `failed` is `condition <= 0`.
- **Caller chain:** `livestock-tick.ts:406`, `tools/registry/foundation.ts:407`,
  `tools/registry/animal-care.ts:429`, `tools/livestock/registry-livestock.ts:2148`.
- **Persisted before/after:** a `water_system` at condition 40 supplies exactly the same litres as
  one at 100; only condition 0 stops supply. `pump`/`well` infrastructure assets do derate linearly
  (`infrastructureKindFactor`), but the opening farm has neither.
- **Ledger/NAV effect:** no progressive economic consequence until total failure; a neglected
  water system is under-priced.
- **Severity:** Medium (progressive/bounded gate).
- **Exact fix:** multiply `supplyL` by a condition service factor derived from
  `structure.condition` mapped across `(STRUCTURE_FAILED_CONDITION_PCT..100)` (e.g. reuse the
  `infrastructureServiceFactor` shape over the structure row), and return it in the status view as
  `conditionServiceFactor`.
- **Positive regression:** `waterSystemStatus` at condition 40 returns materially lower `supplyL`
  than condition 100, and repairing to 100 restores full supply.
- **Negative regression:** condition 100 must return exactly the current `supplyL` (no regression
  for healthy farms); condition 0 must still be 0.

## F-04 — Medium — a `fire` event double-charges the same structure; structures lack per-event dedupe

- **Where:** `src/farmbench/engine/events.ts:1000-1020` (`burnedStructures` +25 on
  `structures[clock.day % length]`) and concurrently `STRUCTURE_DAMAGE_EVENT_IDS` includes `'fire'`
  (`infrastructure-assets.ts:121`), so the loop at `events.ts:1182` calls
  `applyStructureWeatherDamage` for the same event and takes another `severity * 40`.
- **Caller chain:** `events` tick Night.
- **Persisted before/after:** the chosen structure loses 25 points plus the storm-damage share in the
  same tick, and its `stormDamagePct` reflects the combined loss. Unlike assets, structures have no
  `lastStormDamageEventId`, so re-running the same event tick would compound again.
- **Ledger/NAV effect:** an inflated write-down on the fire-target structure (NAV over-penalised);
  also a re-run could compound.
- **Severity:** Medium (bounded but double-counted; no money posting).
- **Exact fix:** in `events.ts`, exclude `'fire'` from the storm loop (it is already handled by the
  burn path) or give `StructureState` a `lastStormDamageEventId` and short-circuit per event id in
  `applyStructureWeatherDamage` (mirroring the asset branch).
- **Positive regression:** one `fire` event yields a single bounded structure loss for the target,
  and a re-invocation with the same event id is a no-op.
- **Negative regression:** storms still damage all exposed structures; a different event id still
  damages the structure.

## F-05 — Medium — dead duplicate fuel-leak helpers

- **Where:** `src/farmbench/engine/machinery.ts:2375` (`fuelTankLeakLitres`) and `2390`
  (`applyFuelTankLeakReserve`) have zero callers. The live path is
  `fuel-pricing.ts#tankLeakLossLitres` → `fuelTankLeakSettlement` → `machinery-system.ts#applyYardTankLeak`.
- **Persisted before/after:** none (helpers never fire).
- **Ledger/NAV effect:** none, but two mathematically divergent leak formulas (this one has no
  40→ condition floor and rounds to 2 decimals) are dead code that can be mistaken for the
  authority.
- **Severity:** Medium (maintenance / evidence risk; the prompt explicitly traces this path).
- **Exact fix:** delete `fuelTankLeakLitres` and `applyFuelTankLeakReserve` from `machinery.ts`, or
  make them thin wrappers over `tankLeakLossLitres` so there is one litre authority.
- **Positive regression:** a static guard (or test) asserts one leak authority produces consistent
  litres for conditions 0, 20, 40.
- **Negative regression:** a condition ≥ 40 still authorises zero leak litres.

## F-06 — Low — pump `refuel` grants winter-grade cold-start protection at summer price

- **Where:** `src/farmbench/tools/registry/machinery-logistics.ts:816` accepts caller
  `grade: 'winter'` for `source: 'pump'` and charges only
  `dieselCentsPerL + ELEVATOR_PUMP_PREMIUM_CENTS_PER_L`; the yard/delivery path is always stamped
  `summer` (`machinery-system.ts` `deliverDueFuel`, and `refuel` `orderYardFuel` grade `'summer'`).
- **Caller chain:** `refuel` handler.
- **Persisted before/after:** `machine.winterDiesel = true` and `coldStartRiskPct = 0` from a
  caller label at no cost.
- **Severity:** Low (a bounded mispricing; no NAV mint).
- **Exact fix:** publish a winter-blend premium constant and add it to the pump price when
  `pumpGrade === 'winter'`, or disallow caller grade and derive it from a persisted winter lot.
- **Positive regression:** `refuel source=pump grade=winter` costs more than `grade=summer` by the
  published premium (or is refused).
- **Negative regression:** `grade=summer` pricing stays unchanged.

## F-07 — Low — `FUEL_LOT_EXIT_OUTLETS` names outlets with no gate consumer

- **Where:** `src/farmbench/engine/fuel-pricing.ts:154-160` declares
  `sale|burn|collateral|custom_hire|feed_diversion|insurance`, but only `sale` (market-channels),
  `collateral` (lender) and `insurance` (insurance) call `fuelLotOutletGate`; `burn` uses the
  narrower `fuelLotExitGate`; no live `custom_hire` or `feed_diversion` diesel consumer exists.
- **Severity:** Low (documentation/API honesty).
- **Exact fix:** either wire the remaining outlets through `fuelLotOutletGate` or trim the
  published outlet union to the three/four that are live (`sale`, `burn`, `collateral`,
  `insurance`).
- **Positive regression:** every id in `FUEL_LOT_EXIT_OUTLETS` has a caller (checked by a source
  scan) or the list matches live outlets.
- **Negative regression:** the three live outlets keep their existing refusals.

## F-08 — Low — storm-damage notice does not list damaged structure ids or a deadline

- **Where:** `src/farmbench/engine/infrastructure-assets.ts:1610-1620` (`STRUCTURE_STORM_DAMAGE`
  message reports only counts and the write-down total).
- **Severity:** Low (observability detail).
- **Exact fix:** include `damagedIds.slice(0, N).join(',')` in the notice message (and the first
  repair deadline convention) so the item is actionable without reading `damagedIds` from the
  return value.
- **Positive regression:** a two-structure storm notice names both ids.
- **Negative regression:** an empty damage set still emits no notice.

## F-09 — Low — yard tank capacity is duplicated instead of read from the structure row

- **Where:** `src/farmbench/engine/machinery.ts:1469` `YARD_TANK_CAPACITY_L = 2000` duplicates
  `scenario.ts:150` `fuel_tank.capacity = 2000`; `refuel`/`orderYardFuel` read the constant, not the
  structure (`machinery-logistics.ts:975,1359`).
- **Severity:** Low (drift risk; they agree today).
- **Exact fix:** derive the cap from the `fuel_tank` structure's `capacity` (with the constant as a
  documented fallback when absent).
- **Positive regression:** shrinking the structure capacity below the constant is respected by the
  tank-capacity gate.
- **Negative regression:** default 2,000 L capacity behaviour is unchanged.

## Scope guardrail confirmation

No source, test, catalog, configuration or `lat.md` file was modified; only files under
`prompt_results/consequences/equipment/12-farm-structures-fuel-and-energy/` were written.