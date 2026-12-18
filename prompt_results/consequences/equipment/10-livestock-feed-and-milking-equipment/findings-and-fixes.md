# Findings and fixes - livestock feed and milking equipment

Severity is my judgment of consequence for a 365-day benchmark: Critical would be a value-minting or universally broken settlement; High is a real bypass or a chain that can strand the enterprise; Medium is a missing or mis-signed consequence with a workaround; Low is a disclosure or consistency defect.

No Critical finding was proven.

## Resolved since prior audit

The prior reports in this folder were historical leads only. Each prior finding is dispositioned below against current source.

| Prior finding | Disposition | Current evidence |
|---|---|---|
| Prior F-10-01 (Medium): `dairyBootstrapPath` step 4 says no catalog mixer is required, but `mix_tmr` refuses without one | **Still open** - carried as FB-10-09 | `src/farmbench/engine/dairy-operations.ts#dairyBootstrapPath` still says "no catalog mixer required"; `src/farmbench/tools/registry/inputs.ts#mix_tmr` still returns `NO_CAPABLE_EQUIPMENT` with `buy_machine` when no serviceable wagon exists. Additionally, `dairyBootstrapPath` has no caller anywhere in `src/farmbench`, which the prior report did not establish. |
| Prior F-10-02 (Medium): the whole milking chain is capital-gated | **Still open** - design characteristic, no fix claimed | `src/farmbench/catalog/data/equipment.json` still prices the parlor at 9,000,000c with a 28-day lead, the tank at 2,200,000c/14 days and the mixer at 3,500,000c/7 days; `buy_livestock` still requires 6-40 dairy head at 200,000c/head. No source change closed this. |
| Prior F-10-03 (Low): tank cooler capacity falls with ambient temperature | **Resolved by disclosure** | `src/farmbench/tools/registry/animal-care.ts#manage_dairy` action `get_dairy_status` now publishes `ambientC`, `requiredCapacityCPerTick` and `holdsTarget`, and `src/farmbench/engine/dairy-operations.ts#servicedCoolerCapacityCPerTick` sizes the paid service to ambient (bounded by the 5 C/tick ceiling). The behavior is intentional and now observable, so no further fix is required. |

Prior gate verdicts (for example the claim that the bootstrap readout is reachable from `manage_dairy status`) were not re-asserted: `dairyBootstrapPath` is not called by any tool in current source.

## High

### FB-10-01 - High - Stored milk skips the quality and quarantine gate when no live dairy herd exists

- **File/symbol**: `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (the `welfareHerds.length > 0` guards around the `milkOutletBlock` call and the `milkPricing` block) and its private `settledMilkPricingFromLots`; `src/farmbench/engine/dairy-operations.ts#milkOutletBlock`.
- **Caller chain**: `sell_product` (markets, order 52) -> `sellLivestockProduct` -> `welfareHerds = state.livestock.filter(species in product species)`. Milk pricing and the outlet gate run only when that list is non-empty. `milkOutletBlock` also receives only `gateLot = lots.find(lot => lot.quantity > 0)`, so even with a herd only the first positive lot is checked.
- **Persisted before/after**: before - a milk lot with `netPriceMultiplier` 0.8, high `scc`, or `quarantined: true` from `createDairyProductSpill`, and a dairy herd exists: the sale applies the frozen multiplier, and is refused for a quarantine or a full dump. after - the herd is sold or dies; the same lot sells `OK` at the catalog base with no SCC discount, no dump share, no spoilage share and no quarantine check.
- **Ledger/NAV effect**: cash and `livestock_sales` margin settle at full base; the frozen discount stored on the lot is never applied. No invariant catches it.
- **Evidence class**: source-verified.
- **Fix**: derive `milkPricing` and the outlet gate from `settledMilkPricingFromLots(lots, quantity)` whenever milk lots exist, independent of live herds; apply every lot through `sharedOutletLotBlock` rather than the first one; keep herd-derived tank/SCC as an additional gate only when herds exist.
- **Negative regression (fix must hold)**: with a quarantined or 0.8-multiplier milk lot and no dairy herd, `sell_product {productId:'milk', quantity:<lot quantity>}` returns the frozen gate code and pays zero; retrying returns the same code with no cash change.
- **Positive regression (ordinary path unchanged)**: with a live dairy herd and a clean lot, the same call settles at the blended multiplier and removes exactly the sold units and book value.

### FB-10-02 - High - A herd-bound bulk tank can be sold, leaving a dangling reference that blocks milking

- **File/symbol**: `src/farmbench/tools/registry/machinery.ts#sell_machine` (order 45) and `src/farmbench/tools/registry/machinery-auction.ts` (list/settle/relist); `src/farmbench/engine/dairy-operations.ts#bulkTankServiceable`; `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock`; `src/farmbench/engine/state/invariants-livestock.ts#assertHerdMilkingAndStamps`.
- **Caller chain**: `manage_dairy action=bind_tank` writes `herd.tankMachineId` -> `sell_machine` checks lease, lien and `boundMachineIds(state.workOrders)` only, then removes the machine -> `collect` sees `herd.tankMachineId !== undefined`, resolves no machine, and `bulkTankServiceable(undefined, ...)` returns false -> `COOLER_UNAVAILABLE` naming `repair_machine`.
- **Persisted before/after**: before - herd `tankMachineId: "<id>"` and a machine with that id. after - the machine is gone, the herd keeps the id, and the invariant still passes because it only requires a non-empty string.
- **Ledger/NAV effect**: the sale credits cash and removes the machine asset; the herd is then unable to milk until another tank is bound (which requires buying one). The Night cooler silently falls back to the default herd cooler.
- **Evidence class**: source-verified.
- **Fix**: refuse `sell_machine`/auction while any herd references the machine as `tankMachineId` or `milkingParlorMachineId` (return `MACHINE_IN_USE` with the herd ids), or clear the reference in the same write and force a rebind; add a referential check to `assertHerdMilkingAndStamps` (id must resolve to a machine when present).
- **Negative regression**: bind a delivered tank, then `sell_machine {machineId:<tank>}` and `list_machine_auction {machineId:<tank>}` both refuse; the herd still collects milk.
- **Positive regression**: sell an unbound tank - proceeds post once, the machine is removed, and no herd field changes.

## Medium

### FB-10-03 - Medium - The bulk tank is not a prerequisite for milking, so its capacity and cooler gate can be bypassed

- **File/symbol**: `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` (tank block at lines 1481-1599); `src/farmbench/engine/dairy-operations.ts#bulkTankOccupancyLitres`, `#coolerForHerd`.
- **Caller chain**: `manage_livestock action=collect product=milk` only checks serviceability when `herd.tankMachineId` is set; the capacity check only runs when some delivered tank is found; otherwise the herd's default cooler (capacity 1.5, working true) drives `tankTempC`.
- **Persisted before/after**: before - dairy herd, no tank. after - milk is collected into inventory and sold; no `tankMachineId`, no 2,000 L cap, no tank condition gate. The herd's `tankMachineId` stays undefined.
- **Ledger/NAV effect**: milk revenue posts normally with no tank capital at all; the 2,200,000c tank is optional.
- **Evidence class**: source-verified.
- **Fix**: require a delivered, serviceable bulk tank (or a serviced robotic milker with an assigned tank) for dairy milk collection, returning `PREREQUISITE` with `buy_machine`; or explicitly document and cap the legacy no-tank path (for example a published small can-shipment cap) so it is a decision, not an accident.
- **Negative regression**: dairy herd with no tank - `collect` refuses with `PREREQUISITE` naming `buy_machine`, and no milk lot or ledger entry is written.
- **Positive regression**: with a delivered tank bound, collect succeeds and occupancy is reported in litres.

### FB-10-04 - Medium - Tank capacity check ignores the incoming collect

- **File/symbol**: `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` (line 1567: `if (usedL > tank.milkCapacityL)`).
- **Caller chain**: `collect` -> `bulkTankOccupancyLitres` -> compare `usedL` only -> append `stockUnits` to inventory.
- **Persisted before/after**: before - `usedL` just below 2,000 L, `inventory` holds that milk. after - the new lot is appended and tank occupancy exceeds `milkCapacityL` (the code in the refusal data even reports `requiredL`). `finalizeHerdTick` caps held herd units at tank capacity but not the collected inventory.
- **Ledger/NAV effect**: milk value above capacity is booked and saleable; the physical cap is not enforced.
- **Evidence class**: source-verified.
- **Fix**: compare `usedL + milkUnitsToLitres(stockUnits) > tank.milkCapacityL` (with a small rounding tolerance) before creating the lot.
- **Negative regression**: occupancy 1,990 L then a 50 lb collect - `TANK_FULL`, no lot, no ledger entry.
- **Positive regression**: occupancy 1,000 L then the same collect - succeeds and reported occupancy is at most the cap.

### FB-10-05 - Medium - The TMR mixer cannot break down or catch fire from its live operation

- **File/symbol**: `src/farmbench/tools/registry/inputs.ts#mix_tmr` (calls `applyMachineWear` only, no `breakdownHazard`/`rollBreakdown`); `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (Night wear/fire only for scheduler-worked machines); `src/farmbench/engine/scheduler/capacity.ts#isYardOnlyMachine` (names "the TMR wagon" as yard-only, so it never gets a work-order slot).
- **Caller chain**: `mix_tmr` -> wear -> returns a healthy-but-worn machine; the machinery Night pass never sees it because no work order is bound.
- **Persisted before/after**: before - a mixer with hours and falling condition. after - the same mixer can never gain `outOfService`/`readyTick` from mixing, and Night fire ignition requires `worked` work-order hours, so fire is unreachable too. Service overdue still blocks the next mix until the Night auto-service.
- **Ledger/NAV effect**: no downtime or repair cash is ever forced by mixer use; only gradual wear and the service quote.
- **Evidence class**: source-verified.
- **Fix**: after the wear write in `mix_tmr`, roll `breakdownHazard(worn, mixingHours)` through `rollBreakdown` on a dedicated stream and set `outOfService`/`readyTick` with a repair quote, refusing later mixes until repaired; or publish an explicit "no-break" design note in the tool description.
- **Negative regression**: force a low-condition mixer and high mixing hours - the mix sets `outOfService` and `readyTick`, and the next `mix_tmr` returns `MACHINE_OUT_OF_SERVICE` naming `repair_machine` until a paid repair.
- **Positive regression**: a healthy mixer mixes and only loses the bounded wear points.

### FB-10-06 - Medium - The catalog tractor-mount and 75 hp requirement is never enforced by `mix_tmr`

- **File/symbol**: `src/farmbench/tools/registry/inputs.ts#mix_tmr`; `src/farmbench/catalog/data/equipment.json` (`tmr_mixer`: `mount: "tractor"`, `required_power_hp: 75`); `src/farmbench/engine/machinery.ts#checkMachineConfigure`.
- **Caller chain**: `mix_tmr` resolves only the mixer; it never looks up a tractor, attachment or `required_power_hp`. The work-order path that does enforce power is unreachable for a yard-only machine.
- **Persisted before/after**: before - a delivered mixer and no tractor. after - the mix succeeds; no power-unit state is read or written.
- **Ledger/NAV effect**: fuel and wear post against the mixer alone; the tractor's fuel/hours are untouched.
- **Evidence class**: source-verified.
- **Fix**: resolve a delivered, serviceable tractor with `power_hp >= required_power_hp` (the starting `utility_tractor_75` qualifies) before mixing, or change the catalog entry to a self-powered machine if that is the intent; echo the resolved power unit in the result.
- **Negative regression**: mixer present, only a 40 hp tractor available - `mix_tmr` refuses `IMPLEMENT_INCOMPATIBLE` naming the 75 hp requirement and writes nothing.
- **Positive regression**: bind the 75 hp tractor - the mix succeeds and reports the power unit.

### FB-10-07 - Medium - The Night milk-dump "loss" is P&L-neutral and held milk is outside NAV

- **File/symbol**: `src/farmbench/engine/livestock-tick.ts#finalizeHerdTick` (dump posting, lines 640-653); `src/farmbench/tools/registry/labor.ts` (night-emergency cooler failure, lines 1792-1809); `src/farmbench/engine/ledger.ts#profitAndLossCents`.
- **Caller chain**: Night full dump -> `dumpedMilkLossCents` -> `postLedgerEntry` with `losses` debit and `livestock_sales` credit. `profitAndLossCents` adds income balances and subtracts expense balances, so the pair cancels exactly.
- **Persisted before/after**: before - herd `productUnits` > 0, `tankTempC >= 9`. after - `productUnits: 0` and one posting pair. Herd `valueCents` is unchanged, and `livestockNavValueCents` does not price `productUnits`, so NAV does not move.
- **Ledger/NAV effect**: zero net NAV and zero net P&L; gross income and expense are both inflated. The real loss is only the foregone future sale.
- **Evidence class**: source-verified.
- **Fix**: either recognize held milk as inventory when produced (inventory debit / livestock_sales credit) and write that inventory off on a dump, or drop the income leg and book the loss against the asset that carried the milk. Do not credit an income account for milk that was never booked as revenue.
- **Negative regression**: a full-dump Night must reduce NAV or P&L by the quoted loss (not by zero), and a replayed Night must not post a second entry.
- **Positive regression**: no dump - no posting and NAV unchanged.

### FB-10-08 - Medium - The bulk tank accumulates no wear or engine hours from milking and cooling

- **File/symbol**: no live `applyMachineWear` caller for a bulk tank (`machinery-system.ts`, `inputs.ts#mix_tmr` and `registry-livestock.ts#collectLivestock` are the only live callers, and they wear work-order machines, the parlor and the mixer); `src/farmbench/engine/dairy-operations.ts#bulkTankCoolerCapacityCPerTick` reads tank condition anyway.
- **Caller chain**: dairy Night tick -> `coolerForHerdWithTank` -> `bulkTankCoolerCapacityCPerTick` -> `machineWorkRateFactor(tank.condition)`. Nothing ever lowers that condition from cooling.
- **Persisted before/after**: before - tank condition 100 at purchase. after - a full year of cooling leaves condition 100 except for cold-exposure nights (up to 6/year); engine hours stay 0, so the 100-hour service clock and machine service never bind on the tank.
- **Ledger/NAV effect**: no tank wear cost; the only upkeep is `service_cooler` (4,500c) and thermostat calibration (worker hours).
- **Evidence class**: source-verified.
- **Fix**: apply bounded wear to the bound tank for its cooling hours on the Night dairy tick (routing through `withRecomputedResale`), so condition, service and repair are live for the 2,200,000c asset; or state in the catalog/status that the tank is condition-exempt except for cold/fire.
- **Negative regression**: after many cooling days, `get_machinery_status` shows nonzero tank engine hours and falling condition, and cooler capacity falls with `machineWorkRateFactor`.
- **Positive regression**: a fresh tank at 100 holds the target when the cooler is serviced and calibrated.

### FB-10-09 - Medium - `dairyBootstrapPath` is dead and contradicts `mix_tmr`

- **File/symbol**: `src/farmbench/engine/dairy-operations.ts#dairyBootstrapPath` (step 4: "no catalog mixer required"); `src/farmbench/tools/registry/inputs.ts#mix_tmr` (`NO_CAPABLE_EQUIPMENT`, "a delivered, serviceable tmr_mixer wagon is required").
- **Caller chain**: no caller exists in `src/farmbench` (verified by repeated literal search). If an agent could read it, step 4 would send them to a tool that refuses without a 3,500,000c purchase.
- **Persisted before/after**: no state change; the helper is unreachable. The contradiction is in the published text, and `lat.md/livestock.md` repeats the stale "no catalog mixer exists" claim (the equipment catalog does define `tmr_mixer`).
- **Ledger/NAV effect**: none directly; an agent following the text wastes rounds.
- **Evidence class**: source-verified.
- **Fix**: wire the path into `get_livestock_guide` or `manage_dairy get_dairy_status`, and correct step 4 to buy/calibrate the mixer (price and lead from the catalog). Correct `lat.md/livestock.md` in the same documentation change.
- **Negative regression**: `mix_tmr` with no mixer returns `NO_CAPABLE_EQUIPMENT` naming `buy_machine`; the bootstrap readout must never claim otherwise.
- **Positive regression**: after a delivered mixer is bought, the same call mixes; the bootstrap readout names that purchase first.

## Low

### FB-10-10 - Low - A refused milk load quotes a disposal cost that the milk path never posts

- **File/symbol**: `src/farmbench/engine/dairy-operations.ts#milkOutletBlock` (`disposalCostCents: MILK_OUTLET_DISPOSAL_COST_CENTS` = 2,500); `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (refusal branches return without a posting or lot removal).
- **Caller chain**: `sell_product` -> `milkOutletBlock` -> refusal `{code, data}` -> dispatcher commits the unchanged state. No caller reads `disposalCostCents`, and `MILK_OUTLET_DISPOSAL_COST_CENTS` has no other reference. The separate `donate` tool can dispose a lot that fails the shared food-safety block (not the milk SCC/tank gate), so a refused milk lot is not absolutely stranded, but the quoted 2,500c is not the settlement the milk path delivers.
- **Persisted before/after**: before - one refused milk lot in inventory. after - the same lot, unchanged, and no ledger entry; repeated attempts repeat the refusal.
- **Ledger/NAV effect**: none from the milk path; the quoted 2,500c never reaches cash or losses.
- **Evidence class**: source-verified.
- **Fix**: either post one once-keyed zero-value disposal (remove or zero the lot, debit losses, credit inventory) on refusal, or remove the unused quote and state that the lot is retained. The lifecycle guide already says no player-initiated dump verb exists.
- **Negative regression**: a refused load posts exactly one disposal entry and clears the lot; a retry returns `ALREADY_SETTLED` and moves no cash.
- **Positive regression**: a saleable load posts no disposal.

### FB-10-11 - Low - Parlor breakdown self-heals for free while the alert says `repair_machine`

- **File/symbol**: `src/farmbench/engine/machinery-system.ts#completeReadyRepairs`; `src/farmbench/tools/registry/machinery-repair.ts#repair_machine` (`REPAIR_ALREADY_PENDING`); `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` (breakdown sets `readyTick` +2 days).
- **Caller chain**: collect -> breakdown -> `outOfService`, `readyTick` -> alert -> `repair_machine` refuses until `readyTick` -> Night `completeReadyRepairs` clears `outOfService` with no cash.
- **Persisted before/after**: before - `outOfService: true`, `readyTick: t`. after two days - `outOfService: false` with the same worn condition; nothing was paid.
- **Ledger/NAV effect**: downtime only; no repair cash.
- **Evidence class**: source-verified.
- **Fix**: either require the paid repair to clear `outOfService` (and keep the ready tick as the repair queue), or keep free downtime but only emit the alert after `readyTick` and name `manage_livestock action=collect` as the recovery.
- **Negative regression**: while `readyTick` is in the future, no alert promises `repair_machine`; after downtime the parlor collects again.
- **Positive regression**: repairing a grounded (not out-of-service) parlor heals condition and charges once.

### FB-10-12 - Low - Lay-up is read as a raw flag by dairy collection but as a year-scoped flag by the fleet

- **File/symbol**: `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` (`parlor.laidUp === true`); `src/farmbench/engine/machinery.ts#machineLaidUpForYear` (used by `mix_tmr` and scheduler binding); `src/farmbench/engine/dairy-operations.ts#bulkTankServiceable` (does not check lay-up at all).
- **Caller chain**: automatic winter lay-up sets `laidUp` with `layUpYearIndex`; after the rollover the scheduler treats the machine as available, `collect` still refuses the parlor, and the tank path ignores lay-up entirely.
- **Persisted before/after**: before rollover - parlor laid up, collect refuses. after rollover - the fleet considers it free, collect still refuses until `draw_machine_from_layup`; a laid-up tank is still treated as serviceable.
- **Ledger/NAV effect**: none directly; inconsistent availability and an 8,500c lay-up/draw path.
- **Evidence class**: source-verified.
- **Fix**: use `machineLaidUpForYear(machine, state.clock.yearIndex)` consistently in collect and `bulkTankServiceable`, so all dairy paths agree with the fleet.
- **Negative regression**: after rollover, a prior-year lay-up does not block collect; a current-year lay-up does, on every dairy path.
- **Positive regression**: `draw_machine_from_layup` clears the stamp and collect works.
