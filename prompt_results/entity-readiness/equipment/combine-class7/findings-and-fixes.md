# Findings and fixes — `combine_class7` ("Combine (used class 7)")

Ranked source-derived findings for the class-7 combine entity. Every finding carries exact file/symbol fixes and positive/negative regression scenarios. Evidence class is `source-verified` unless stated otherwise; runtime was **not re-probed**. Seed 7 / `standard` / canonical opening / 365-day horizon. No `Critical` finding was found (no core-loop blocker, state corruption, harness crash or money mint source-verified). **Totals: 3 High, 4 Medium, 4 Low (11 findings).**

## High

### CC7-001 — Advertised combine loss/calibration settlement is dead on the live harvest path

The machinery system's settlement branch — `combineRotorLossPct` (concave/fan/speed windows, +1 pt per out-of-window setting, +1.5 pt/kph over 8, 12% cap), `crackedGrainDockPct` (4% cap), and the 365-day combine calibration that clears the 2% base rotor loss — cannot reach a live grain lot. `engine/crop-completion.ts#applyHarvestCompletion:1152-1162` mints the lot with `combineLossApplied: true`, and `engine/machinery-system.ts#applyCombineLoss:796` skips any lot for which `hasCombineLossApplied` (`engine/harvest.ts:16-19`) is true. The real lot is instead priced by a different model, `engine/harvest.ts#combineLossFromSettings:189-239` via `crop-completion.ts:995-999`, which has different thresholds (speed >7, fan <600/>1300, concave >20/<3, sieve), no base loss, and no calibration input. `NOTICE-COMBINE-LOSS` (`machinery-system.ts:809-821`) is therefore never emitted. Calibration status persists (`tools/registry/machinery-logistics.ts:143-154`) and does affect fuel uplift (`machinery-system.ts:471-478`), but has no effect on graded bushels.

**Fix (exact symbols):** Make one model authoritative. Preferred: keep `applyCombineLoss` (`engine/machinery-system.ts:736-824`) as the single settlement authority and remove `combineLossApplied: true` from `engine/crop-completion.ts:1162` for `harvest_crop` lots, while folding the machine-bound settings already present on `order.effectData` into its `settings` object (`:758-777`); or, alternatively, delete the dead `applyCombineLoss` branch and migrate `COMBINE_ROTOR_LOSS_BASE_PCT`, `combineRotorLossPct`, `crackedGrainDockPct` and `calibrationOverdue('combine', …)` into `combineLossFromSettings` (`engine/harvest.ts:189-239`) with a machine-state argument. Either way, assert only one of the two paths stamps/mutates lot quantity and value.

**Positive regression:** Fixed-seed harvest with `calibrate_equipment(kind:'combine')` and in-window concave 12 mm / fan 900 rpm / speed 6 kph yields full graded bushels; the same harvest with a stale >365-day calibration or speed 12 kph visibly reduces graded bushels and emits one `COMBINE_SETTINGS_LOSS` notice.
**Negative regression:** With stale calibration + speed 12 kph, the notice is absent or graded bushels are unchanged; with both models live, bushels are reduced twice.

### CC7-002 — 350 bu grain tank and `unload_grain` capability are entirely unwired

The catalog advertises `grain_tank_bu: 350` and the operation `unload_grain` (`catalog/data/equipment.json`, `catalog/equipment.ts#EQUIPMENT_OPERATIONS:18`, `engine/scheduler/work-orders.ts:25`), but `grain_tank_bu` has no consumer anywhere under `src/`, no `MachineState` fill field exists, no full-tank gate runs, and no tool named `unload_grain` is registered (the registry contains `refuel`, `store_grain`, `manage_storage`, but no unload tool). Harvested bushels appear directly in `inventory` at completion (`engine/crop-completion.ts:1152-1163`), so the combine's grain-handling buffer and its truck/bin unload leg are advertised but nonfunctional. The rejection code/data promised by the design (`GRAIN_TANK_FULL` → `unload_grain`) cannot be produced.

**Fix (exact symbols):** Add `grainTankBu`/`grainTankFillBu` to `MachineState` in `engine/state/land-state.ts`; initialize from catalog `grain_tank_bu` in `engine/scenario.ts:346-372` and `tools/registry/machinery.ts:430-462`; gate completion in `engine/crop-completion.ts#applyHarvestCompletion` (near `:995-1162`) on available tank space with code `GRAIN_TANK_FULL` and `enablingTool: 'unload_grain'`; register one `unload_grain` tool in `tools/registry/machinery.ts#machineryToolEntries` that transfers `grainTankFillBu` to a resolved truck/bin/inventory lot through `applyEffects`, with integer bushels and no caller-supplied price.

**Positive regression:** Harvesting past 350 bu pauses/refuses with `GRAIN_TANK_FULL` naming `unload_grain`; calling `unload_grain` empties the tank into a bin/truck lot and the next pass completes.
**Negative regression:** Bushels appear in `inventory` with no tank fill ever recorded, or an agent calls `unload_grain` and receives `UNKNOWN_TOOL`.

### CC7-003 — `get_machinery_status` inverts cold-start failure risk

`tools/registry/machinery.ts:279-281` computes `coldStartRiskPct` as `coldStartFailureRisk(machine.winterDiesel !== true, freezing)`. The helper's first parameter is `winterDiesel` (`engine/machinery.ts#coldStartFailureRisk:998-1004`): summer fuel in a freeze is 0.25, winter fuel is 0. The `!== true` argument inverts this, so a summer-diesel combine in a freeze is reported as 0% risk and a winter-grade combine as 25%. The engine breakdown path uses the correct boolean (`machinery-system.ts:182-185`), so observation contradicts physics.

**Fix (exact symbols):** At `tools/registry/machinery.ts:280-281`, pass `machine.winterDiesel === true` (or simply `machine.winterDiesel ?? false`) as the first argument to `coldStartFailureRisk`.

**Positive regression:** With `fuelGrade:'summer'`, `winterDiesel` false and a freezing day, status reports `coldStartRiskPct: 0.25`; after `refuel(grade:'winter')`, it reports 0, matching the engine's added breakdown probability.
**Negative regression:** The two readouts disagree in either direction, or winter fuel still shows 25%.

## Medium

### CC7-004 — Fuel burn is charged to cash twice for a fuel-regime combine

A combine enters the on-board fuel regime when `refuel` stamps `fuelTankL` (`tools/registry/machinery-logistics.ts:373-397`), paying cash at the pump (`:274-290`) or via a prepaid delivery (`:563-584`). Its physical burn then debits only the tank (`engine/machinery-system.ts:253-258`). But the scheduler posts a separate `fuel` debit / `cash` credit for every progressed order through `postWorkOrderCosts` (`engine/scheduler/index.ts:1212-1254`, called at `:1579-1585`) using `workOrderFuelBurnL` (`machinery-system.ts:432-455`), without checking `fuelTankL`. The same litres therefore hit cash twice, overstating harvest cost and understating profit.

**Fix (exact symbols):** At `engine/scheduler/index.ts#postWorkOrderCosts:1212-1254` (or the call site `:1579-1585`), detect `machine.fuelTankL !== undefined` and use the inventory-credit posting already defined in `engine/machinery.ts#fuelConsumptionPosting:770-794` for regime machines; post the `cash` credit only for non-regime machines. Alternatively have `createMachinerySystem.run` (`machinery-system.ts:253-258`) post an offsetting `inventory`/`cash` reversal for the regime tank draw — but the single-writer fix at `postWorkOrderCosts` is preferred.

**Positive regression:** A fixed-seed combine year has exactly one cash debit per burned litre (reconcile `fuel_expense`/`fuel` postings against `fuelTankL` drawdown); NAV/cash match a hand-computed P&L.
**Negative regression:** Total `cash` credits from `fuel` + `fuel_expense` postings exceed litres drawn from `fuelTankL` × quoted price, or a non-regime machine stops being charged.

### CC7-005 — Used-unit acquisition bypasses the canonical resale basis

`tools/registry/machinery.ts:438-445` mints a used unit with `fullConditionValueCents = used_price` and `resaleValueCents = used_price × 58/100` (condition 58, 2000 engine hours). `engine/machinery.ts#realisticResaleValueCents:305-315` — which applies hours/age depreciation and the 25% `USED_MACHINE_SALE_HAIRCUT_PCT` (`:1143`) through `appraisalResaleCents` (`engine/transaction-friction.ts:127-142`) — is not used. The bought unit therefore enters NAV above what `machineSaleQuoteCents` (`:1151-1153`) or auction would realise, and repair quotes (`machinery-repair.ts:181-190`) inherit the inflated basis.

**Fix (exact symbols):** In `tools/registry/machinery.ts#buy_machine`, after constructing the machine with `engineHours: 2000` and condition `USED_MACHINE_CONDITION`, compute `resaleValueCents` via `realisticResaleValueCents(machine, USED_MACHINE_CONDITION)` and set `fullConditionValueCents` from `fullConditionValueCents(machine)` (`engine/machinery.ts:255-263`) rather than the raw `used_price`.

**Positive regression:** Immediately after buying a used combine, `get_machinery_status.saleQuoteCents` equals the NAV resale bucket; an immediate resale yields no paper gain.
**Negative regression:** `resaleValueCents > machineSaleQuoteCents(machine)` at mint, or a buy-then-sell sequence increases NAV.

### CC7-006 — Cold exposure bypasses the canonical condition-write site

`engine/machinery-system.ts#applyMachineColdExposure:1107-1114` writes `condition` and `resaleValueCents: round(fullConditionValueCents × condition / 100)` directly. Every other condition mutation routes through `withRecomputedResale` (`engine/machinery.ts:286-298`), which recomputes resale via `realisticResaleValueCents` (hours/age/haircut). After a cold night the carried resale therefore sits on a different basis than `machineSaleQuoteCents`, so status readouts and NAV disagree with the sale outlet.

**Fix (exact symbols):** In `applyMachineColdExposure`, replace the direct writes with `withRecomputedResale(machine, condition)` and add `coldStartRiskPct` as a separate field; keep the existing exposure counters and notice.

**Positive regression:** After a freezing night, `machine.resaleValueCents === realisticResaleValueCents(machine, machine.condition)` and `saleQuoteCents` matches it.
**Negative regression:** Post-cold `resaleValueCents` exceeds or falls below `machineSaleQuoteCents` for the same condition.

### CC7-007 — Cracked-grain dockage is computed but never charged

`engine/harvest.ts#crackedGrainDockPct:1083-1099` (capped 4%) is only consumed by the dead `applyCombineLoss` branch (`CC7-001`). On the live path `engine/harvest.ts#combineLossFromSettings:189-239` returns `dockageCentsPerBu`, but `engine/crop-completion.ts:995-999,1148,1191-1195` uses only `rotorLossPct` and `crackedGrainPct`; the dockage cents are never subtracted from `valueCentsPerUnit`. A cracked lot is downgraded to `sample` only when `cracked > 0.08` (`:1148`), so moderate cracking is free.

**Fix (exact symbols):** In `engine/crop-completion.ts#applyHarvestCompletion` (around `:995-999` and the `valueCentsPerUnit` construction feeding `harvestToInventory` at `:1152`), subtract `combineLoss.dockageCentsPerBu` from the per-bushel value, and remove the duplicate dockage path in `engine/machinery-system.ts#applyCombineLoss` (or formally make one of the two authoritative per `CC7-001`).

**Positive regression:** A hot-rotor/tight-concave pass produces a lot whose `valueCents / quantity` is lower by the published dockage, with one `COMBINE_SETTINGS_LOSS`-equivalent notice.
**Negative regression:** Two lots with identical quantity but different cracked percentages settle at the same cents per bushel, or dockage is applied twice.

## Low

### CC7-008 — `lay_up_machine` schema omits the `machine_id` alias

`tools/registry/machinery-logistics.ts:714-720` declares an explicit closed `inputSchema` with only `machineId`, while the handler reads `stringArgAny(input, 'machineId', 'machine_id')` (`:723`). The dispatcher validates raw arguments before normalization (`runner/dispatcher.ts:1169`, `runner/tool-validation.ts:39-71`), so a provider using the documented snake_case alias is rejected with `VALIDATION_ERROR` before reaching the handler.

**Fix (exact symbols):** Add `machine_id: { type: 'string' }` to `layUpToolEntry.tool.inputSchema.properties` in `tools/registry/machinery-logistics.ts:714-720` (matching `tools/input-schema-fallbacks.json#lay_up_machine`).

**Positive regression:** `lay_up_machine({machine_id:'M-…'})` posts 8,500¢ and stamps `laidUp`, identically to the camelCase form.
**Negative regression:** The snake_case form returns `VALIDATION_ERROR` while camelCase succeeds.

### CC7-009 — 18% header-mismatch loss is disclosure-only

`engine/harvest.ts#HEADER_MISMATCH_LOSS_PCT:263` and `#headerMismatchOutcome:280-294` price an 18% field loss plus 5% dockage, but the live gate `engine/scheduler/machine-capability.ts:183-199` calls it only to fill `mismatchLossPct`/`mismatchDockageCentsPerBu` on an `ok:false` rejection. `tools/registry-work-order-harvest.ts:220-231` never sets `effectData.headerMismatch`, so `harvestToInventory`'s priced mismatch branch (`harvest.ts:430-456`) is unreachable from the public tool surface. The agent sees a fail-closed `IMPLEMENT_INCOMPATIBLE`, never the 18% outcome the design advertises.

**Fix (exact symbols):** Choose one policy explicitly: either stamp `headerMismatch: true` on an accepted order in `tools/registry-work-order-harvest.ts:220-231` and relax `machineCapabilityVerdict` (`engine/scheduler/machine-capability.ts:169-201`) so a mismatched header prices the loss instead of rejecting, or delete the dead priced branch/constants and document that mismatch is fail-closed. Update `lat.md/machinery-labor.md`/`lat.md/catalog-domains.md` prose to match (documentation only, outside this audit's edit scope).

**Positive regression:** A mismatched-header harvest either yields 18% fewer graded bushels with a specific notice, or is refused with `IMPLEMENT_INCOMPATIBLE` and no ambiguous priced-loss claim.
**Negative regression:** The tool advertises `mismatchLossPct: 18` yet no lot or rejection outcome reflects it.

### CC7-010 — Observation fuel-reserve panel reads nonexistent fields

`engine/observe.ts:127-145` builds its fuel view from `machine.fuelL` and `machine.reserveL` via an `as unknown as` cast, but the persisted fields are `fuelTankL` and `FUEL_TANK_RESERVE_L` (`engine/machinery.ts:819`, status readout `tools/registry/machinery.ts:260-271`). Both cast fields are therefore `0`, so `lowReserveCount` is always 0 and the `enablingTool: 'refuel'` hint never fires from `buildObservation`, even when `get_machinery_status` correctly reports `lowFuelReserve: true` and the machinery system emits `FUEL_RESERVE_LOW`.

**Fix (exact symbols):** In `engine/observe.ts#buildObservation:127-137`, read `machine.fuelTankL ?? 0` and the shared `FUEL_TANK_RESERVE_L` constant instead of the cast `view.fuelL`/`view.reserveL`.

**Positive regression:** After drawing a combine tank to the 5 L floor, `get_observation` shows `fuel.lowReserveCount >= 1` with `enablingTool: 'refuel'`.
**Negative regression:** A dry tank still reports `lowReserveCount: 0`.

### CC7-011 — Breakdown wear ignores the warm/cold factor computed for the tick

`engine/machinery-system.ts:218` computes `wearFactor = freezing ? COLD_WEAR_MULTIPLIER(2) : 0.5`, but the breakdown branch at `:232` calls `applyMachineWear(machine, { hours, wearFactor: 2, weather })` with a literal `2`. A combine that breaks down on a warm day accrues four times the condition loss of a non-breaking peer for the same hours, and the cold-season multiplier loses its meaning on breakdown ticks.

**Fix (exact symbols):** At `engine/machinery-system.ts:232`, pass the already-computed `wearFactor` variable instead of `2`.

**Positive regression:** Two identical warm-day orders, one with a seeded breakdown, lose the same `wearPoints` besides the breakdown's own consequences; a cold-day breakdown uses 2.
**Negative regression:** Warm-day breakdown wear is `4×` the non-breakdown wear with identical hours and weather.

## Coverage note

Every finding above is `source-verified` from current `src/` symbols; none relies on `plans/`, `deferred/`, or a prior audit folder for status. No runtime probe was authorized, so no finding claims a runtime success or a runtime frequency. Fix descriptions are proposals only — no source, test, catalog, config or `lat.md/` file was modified by this audit.
