# Findings and fixes — mulcher entity audit

Severity: **Critical** = core-loop blocker / state corruption / harness crash /
money mint. **High** = advertised capability dead, materially misleading,
economically exploitable, or major compliance gap. **Medium** = partial mechanic,
hidden state or material agent friction. **Low** = localized schema/document/
helper drift.

All findings are **source-verified** against the current tree. No runtime probe
was performed. Counts: Critical 0 · High 6 · Medium 4 · Low 3.

---

## MUL-001 — High — Mulcher identity is not required to run `mulch`/`terminate_cover`

The shared binding gate checks **fleet-wide** capability, not the bound machine's
own catalog capabilities, except for `spray` and `harvest`. Once any mulcher is
owned, a bare tractor can execute both mulcher operations and earn their field
effects. Source: `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`
(107-140, especially 122-126); callers at `tools/registry-work-order-activation.ts`
and `scheduler/index.ts` auto-dispatch.

**Fix.** In `machineCapabilityVerdict`, extend the bound-equipment check beyond
`spray`/`harvest` to require `boundEquip.capabilities.includes(order.operation)`
for `mulch` and `terminate_cover` (and the configured `attachmentId`'s catalog
capabilities when present), returning
`{ok:false, code:'NO_CAPABLE_EQUIPMENT', data:{operation, machineId,
enablingTool:'configure_machine'}}` when absent.

- **Positive regression:** own a mulcher, `configure_machine attachmentId=<mulcher>`,
  `start_work_order operation=terminate_cover`, `activate_work_order` → OK, order
  completes and cover N/residue increase.
- **Negative regression:** own a mulcher but bind only the 75 hp tractor with no
  attachment → `NO_CAPABLE_EQUIPMENT`, no field mutation and no cash movement.

## MUL-002 — High — Power/capability gate is optional on activation

`checkMachineConfigure` only enforces `required_power_hp` and operation
capability when the caller supplies `attachmentId`; `resolveMachineBinding`
passes `requiredPowerHp: attachmentRec?.required_power_hp ?? null`. A tractor
below 75 hp is admitted by default. Source:
`src/farmbench/engine/machinery.ts#checkMachineConfigure` (463-497),
`src/farmbench/tools/registry-work-order-activation.ts#resolveMachineBinding`
(852-862), `src/farmbench/tools/registry/machinery-configure.ts:143-153`.

**Fix.** In `resolveMachineBinding` and `configure_machine`, derive the effective
attachment from the persisted `machine.attachmentId ?? machine.configure?.attachmentId`
when the caller omits `attachmentId`, and pass its catalog `required_power_hp` to
`checkMachineConfigure`; reject `IMPLEMENT_INCOMPATIBLE` with the power figures
when the power unit is under 75 hp.

- **Positive regression:** 75 hp tractor + `configure_machine attachmentId=<mulcher>`
  → OK with `switchHours: 0.5`, `switchKm: 4`.
- **Negative regression:** 60 hp tractor + mulcher attachment →
  `IMPLEMENT_INCOMPATIBLE` naming 75 vs 60 hp, no `attachmentId` persisted, no
  work order activated.

## MUL-003 — High — 8 ac/h / 4.6 m capacity is caller-controlled, not catalog-derived

`createOperationWorkOrder` builds geometry from `numberArg(input,'implementWidthM',6)`
and `speedKmh` default 6; `MachineSchema.acres_per_hour` (8) and
`working_width_m` (4.6) are never consulted. An agent can complete a field in
near-zero hours. Source: `src/farmbench/tools/registry-work-orders.ts:316-320`;
catalog `equipment.json:498,500`; `engine/physics.ts#planOperation`.

**Fix.** In `createOperationWorkOrder`, resolve width/speed from the bound
implement's catalog row (`context.catalog.equipment.machines`) and clamp the
derived `areaRateAcH` to the catalog `acres_per_hour`; ignore or bound
caller-supplied `implementWidthM`/`speedKmh` to the published bands.

- **Positive regression:** mulch a 40 ac field with the catalog 4.6 m / 8 ac/h
  rate → about 5 productive hours and matching fuel/wear postings.
- **Negative regression:** send `implementWidthM:600, speedKmh:200` →
  `VALIDATION_ERROR` (or a clamped 8 ac/h rate), never a sub-minute completion.

## MUL-004 — High — Service advertisement understates the actual Night debit

`schedule_maintenance` reports `machineMaintenanceCostCents(machine)` (2% of
purchase value + 12,000¢ = 36,000¢ for a new mulcher), but
`runScheduledMaintenance` charges
`max(fullConditionValue×(100−condition)/100 + 12,000, purchaseCost×0.02+12,000)`
and also restores condition to 100. At condition 58 the charge is ≈516,000¢.
Source: `src/farmbench/engine/machinery.ts#machineMaintenanceCostCents` (166-172);
`src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` (1151-1164);
tool at `tools/registry/machinery.ts:639-678`.

**Fix.** Either make `runScheduledMaintenance` charge only
`machineMaintenanceCostCents(machine)` and stop reconditioning, or have
`schedule_maintenance` return the exact amount it will charge (the
`fullConditionValue`-based reconditioning quote) so the advertised and settled
figures agree.

- **Positive regression:** at condition 58, `schedule_maintenance` reports X¢;
  the Night posting debits exactly X¢ and posts `MAINTENANCE_COMPLETED`.
- **Negative regression:** with 40,000¢ cash and X>40,000¢, service is deferred
  with `MAINTENANCE_DEFERRED`, cash unchanged and condition unchanged.

## MUL-005 — High — Dry tank does not stall an unrefuelled mulcher

The mulcher catalog row has `fuel_capacity_l: null` and `fuel_l_per_hour: null`,
so `machine.fuelTankL` stays undefined and the `fuelBurnAgainstReserve` dry check
and order pause never run. The scheduler still posts fuel expense (12 L/h
fallback) and the order completes. Source:
`catalog/data/equipment.json:499,501,513`;
`src/farmbench/engine/machinery-system.ts:192-203,253-258,276-289`;
`#workOrderFuelBurnL` (432-455), `#fuelRateLPerHour` (379-398);
`src/farmbench/engine/scheduler/index.ts:1566-1585`.

**Fix.** In `workOrderFuelBurnL`/scheduler cost posting, draw diesel from the
yard/tractor inventory for implements whose catalog capacity is null, and pause
the order with a specific `FUEL_REQUIRED` code when usable litres are zero; or
require `refuel` to establish `fuelTankL` before activation of a fuel-burning
operation.

- **Positive regression:** refuel the mulcher (100 L), run a long termination →
  `FUEL_RESERVE_LOW`, then `paused_operator` "machine refuel — tank dry" with a
  `refuel` enabling tool.
- **Negative regression:** without refuelling, a long `terminate_cover` order
  is refused or paused before completion; no crop effect and no phantom free fuel.

## MUL-006 — High — Lay-up neither blocks hitching nor has an un-lay path

`laidUp` is read only by observation/alerts and cold-exposure suppression.
`capacityResourcesForState`, `machineCapabilityVerdict`, `machineGrounded` and
activation ignore it, so a laid-up machine still counts and can be bound. No
writer clears it, and the "laid up" alert's enabling tool is `lay_up_machine`
(the cause, not the cure). Source:
`src/farmbench/engine/scheduler/capacity.ts:87-93`;
`src/farmbench/engine/scheduler/machine-capability.ts:74-104`;
`src/farmbench/engine/machinery.ts#machineGrounded` (401-403);
`src/farmbench/engine/observe-alerts.ts:931-937`;
`src/farmbench/engine/machinery-system.ts:1088`.

**Fix.** Add `!(machine.laidUp === true && machine.layUpYearIndex === currentYear)`
to the serviceable-fleet predicate and `machineCapabilityVerdict`, returning
`MACHINE_LAID_UP` with `enablingTool:'unlay_machine'`; add a phase-gated
`unlay_machine` tool that clears `laidUp`/`layUpRequested` non-destructively at
spring activation.

- **Positive regression:** `lay_up_machine` → 8,500¢ posted, `laidUp:true`; a
  subsequent `activate_work_order` is refused `MACHINE_LAID_UP`; `unlay_machine`
  clears the seam and activation succeeds.
- **Negative regression:** laid-up machine contributes no capacity slot and
  takes no cold-exposure loss; a second `lay_up_machine` returns `ALREADY_LAID_UP`.

## MUL-007 — Medium — 0.5 h attach time is reported but never charged

`checkMachineConfigure` returns `switchHours` (0.5 h attach + 1 h header) and
`switchKm` (×8 kph), but both `configure_machine` and activation only add
`switchKm` to order distance; `switchHours` never reaches engine hours, order
progress or a labour charge. Source:
`src/farmbench/engine/machinery.ts#checkMachineConfigure` (514-523),
`src/farmbench/tools/registry/machinery-configure.ts:366-390`,
`src/farmbench/tools/registry-work-order-activation.ts:643-652`.

**Fix.** At both call sites, apply `switchHours` to the bound active/reserved
order's `lastProgressHours`/`totalDistanceKm` accounting or post a labour cost
through `applyEffects`, so the 4 km switch trip has a matching 0.5 h engine-hour
charge.

- **Positive regression:** attach the mulcher during an active order → order
  engine hours +0.5 and distance +4 km.
- **Negative regression:** no attachment change → `switchHours: 0`, `switchKm: 0`,
  no charge.

## MUL-008 — Medium — Mulching has no condition-dependent residue outcome

`applyFieldOperationCompletion` for `mulch` always sets `residueKgHa × 0.6`
and stamps the date; it never reads saturation, frost, compaction or
`stoneLoad`. Mud/frost only change wear/fuel, not the residue return the prompt
calls out (smearing, scalping, bad spread). Source:
`src/farmbench/engine/crop-operations.ts:1207-1215`.

**Fix.** In the `mulch` branch, read persisted `field.soil.saturation`,
`field.soil.temperatureC` and `field.stoneLoad`; apply a reduced incorporation /
extra residue loss and compaction penalty on saturated, frozen or stony ground,
with a disclosed notice.

- **Positive regression:** dry trafficable stand → residue ×0.6 and the
  `lastMulchYearIndex` bonus is earned at harvest.
- **Negative regression:** frozen or >0.85 saturation mulch → smaller residue
  return, added compaction and a notice naming the condition; no silent full bonus.

## MUL-009 — Medium — Cover termination has a free, machine-independent path

`terminate_intercrop` banks `profile.nitrogenCreditKgHa` and residue at
`costCents: 0` with no work order, machine, operator or fuel, so the mulcher's
`terminate_cover` capability is not the only way to earn the cover benefit.
Source: `src/farmbench/engine/intercropping.ts#terminateIntercrop` (354-403),
tool `src/farmbench/tools/registry/intercropping.ts:97`.

**Fix.** Route `terminateIntercrop` through a bound `terminate_cover` work order
(or require an explicit capable machine id and charge fuel/wear), returning
`ENABLING_TOOL_REQUIRED` with `start_work_order`/`terminate_crop` when no machine
is bound.

- **Positive regression:** terminate via mulcher work order → N, residue, fuel
  and 0.5 h attach/wear all posted once.
- **Negative regression:** direct `terminate_intercrop` with no machine →
  `ENABLING_TOOL_REQUIRED`, intercrop seam and soil N unchanged.

## MUL-010 — Medium — Non-cover stand can be terminated silently

`createTerminateWorkOrder` only checks that `cropStand` exists;
`applyCoverTermination` returns unchanged for a non-cover stand, but
`applyCropWorkOrderCompletion`'s `terminate_crop` branch then deletes the stand,
so terminating a standing corn crop destroys it with no N or residue return and
no refusal. Source:
`src/farmbench/tools/registry-work-orders.ts#createTerminateWorkOrder` (1412-1447);
`src/farmbench/engine/crop-operations.ts:972-978`;
`src/farmbench/engine/crop-completion.ts:1431-1441`.

**Fix.** In `createTerminateWorkOrder` and `applyCoverTermination`, reject with
`NOT_A_COVER` unless the stand is `cover_mix`/`alfalfa` or a valid zoned cover
credit exists.

- **Positive regression:** `cover_mix` termination → stand removed, N and
  residue banked, weed seedbank reduced.
- **Negative regression:** corn stand → `NOT_A_COVER`; crop stand, N and residue
  unchanged, no work order created.

## MUL-011 — Low — Overdue service is advisory only

`machineServiceOverdue` has no live callers; the 100-hour service countdown
reaches only alerts and the shop due list, not capacity or work gating (the
500 km leg is `realism_v1`-only odometer). Source:
`src/farmbench/engine/machinery.ts#machineServiceOverdue` (406-408),
`src/farmbench/engine/observe-alerts.ts:717-720`, `src/farmbench/engine/shop.ts:209,284,409`.

**Fix.** Call `machineServiceOverdue` in `machineCapabilityVerdict` or
`capacityResourcesForState` to degrade the rate factor / ground the machine, and
emit a specific `SERVICE_OVERDUE` code naming `schedule_maintenance`.

- **Positive regression:** serviced machine → full rate and no alert.
- **Negative regression:** >100 h since service → degraded rate or
  `SERVICE_OVERDUE` with enabling tool; invariants still hold.

## MUL-012 — Low — Helper naming/scope drift in resale, repair and auction

`auctionRealisedGrossCents` returns gross before the 3% + 15,000¢ fees applied by
`auctionSettlement`; `resaleValueAtCondition` ignores hours (added by
`realisticResaleValueCents`); `repair_machine` returns both a full-basis
published quote and a resale-basis charged quote. Live settlement is correct,
but the prompt describes them as single combined helpers. Source:
`src/farmbench/engine/machinery.ts:266-315,585-615,1195-1319`;
`src/farmbench/tools/registry/machinery-repair.ts:177-190,271-281`.

**Fix.** Rename the narrow helpers (or add clearly named combined wrappers) and
align the source-symbol links in `lat.md/machinery-labor.md` so documentation
matches the live calculation split.

- **Positive regression:** private sale and auction of the same mulcher at the
  same condition/hours produce the same published gross and fee breakdown.
- **Negative regression:** a caller-supplied fee/price is ignored and echoed in
  `ignoredArgs`; no cash mint from an inflated quote.

## MUL-013 — Low — No mulcher-specific settings, and generic tyre debt applies by default

`CALIBRATION_KINDS` correctly excludes a mulcher (no fake overdue calibration),
but no cutting-height/residue-spread setting is exposed, and a never-calibrated
mulcher silently pays the 8% tyres-overdue fuel uplift. Source:
`src/farmbench/engine/calibration.ts#CALIBRATION_KINDS/#CALIBRATION_INTERVAL_DAYS`
(35-40,56-63), `#calibrationOverdue` (202-230);
`src/farmbench/engine/machinery-system.ts#regimeFuelUplift` (465-490);
`src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry` (41-179).

**Fix.** Document that the mulcher inherits tractor/tyre calibration only, and
if cutting height or residue spread are intended features, add bounded schema
keys and a live consequence in the `mulch` completion branch; otherwise leave as
an explicit non-feature.

- **Positive regression:** `calibrate_equipment kind=tyres` on the tractor
  clears the 8% uplift for subsequent mulch work.
- **Negative regression:** no mulcher calibration kind is accepted; a
  `kind:'mulcher'` call returns `VALIDATION_ERROR` with `validKinds`.
