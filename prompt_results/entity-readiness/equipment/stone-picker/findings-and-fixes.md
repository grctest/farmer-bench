# Findings and fixes — stone picker

Ranking: **Critical** = core-loop blocker / state corruption / harness crash / money
mint; **High** = advertised capability dead, materially misleading, economically
exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or
material agent friction; **Low** = localized schema/document/helper drift.

Counts: Critical **0**, High **5**, Medium **5**, Low **2**.

All claims in this file are **source-verified** from current `src/`; no runtime probe
was performed.

---

## SP-01 — High — Catalog 3 ac/h and 2.4 m never reach the work-order rate

The catalog row publishes `acres_per_hour: 3` and `working_width_m: 2.4`
(`catalog/data/equipment.json#stone_picker`). The live rate comes instead from
caller-supplied `implementWidthM`/`speedKmh` (defaults 6 m / 6 kph) in
`tools/registry-work-orders.ts#createOperationWorkOrder` lines 316-326, which feeds
`engine/physics.ts#planOperation`. `acres_per_hour` is read only by
`catalog/economics.ts#representativeMachineHoursPerHa` (plant/harvest reporting). No
bound is applied to the caller width/speed, so an agent can complete a 40-acre pass in
one tick by passing large values, or unknowingly work at 7.1 ac/h with the defaults.

**Fix.** In `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`,
accept an optional `context` catalog and derive `implementWidthM` and `speedKmh` from
the bound machine's `equipmentId`/`attachmentId` catalog row (use
`acres_per_hour` as the authoritative rate; derive speed only when the row publishes
it). Reject caller overrides with `VALIDATION_ERROR` unless within a catalog-derived
band; apply the same derivation in
`src/farmbench/tools/registry-work-order-zones.ts#planForZoneRequest`.

**Regression.** Positive: create a stone_pick order bound to the picker/75 hp tractor
and confirm `areaRateAcH ≈ 3` (after condition factor) without passing width/speed.
Negative: submit `implementWidthM: 1000, speedKmh: 1000` and confirm
`VALIDATION_ERROR` and unchanged `state.workOrders`.

---

## SP-02 — High — Picker/tractor compatibility is optional at activation and dispatch

`checkMachineConfigure` (`engine/machinery.ts:463-524`) enforces 75 hp and the
`stone_pick` capability only when `attachmentId` is supplied. Activation
(`tools/registry-work-order-activation.ts#resolveMachineBinding`, 753-884) skips the
check when the arg is absent, and `machineCapabilityVerdict`
(`engine/scheduler/machine-capability.ts:68-220`) tests only fleet-wide capability
(109-118), never that the *bound* machine carries `stone_pick`. An order can therefore
run on a tractor or cultivator with no picker attached.

**Fix.** In `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`,
add a per-machine check: resolve the machine's `attachmentId`/`configure.attachmentId`
catalog row and require `capabilities.includes(order.operation)` and
`power_hp >= required_power_hp` for `stone_pick` (mirror the spray/harvest branch).
In `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`,
require an explicit `attachmentId` or an already-stamped attachment for
`stone_pick`, returning `IMPLEMENT_INCOMPATIBLE` with a name of `configure_machine`.

**Regression.** Positive: bind picker to utility_tractor_75, activate, work order goes
`active`. Negative: activate the same order with `machineId` of a machine whose
attachment lacks `stone_pick` and confirm `IMPLEMENT_INCOMPATIBLE` with no state change.

---

## SP-03 — High — Leased picker becomes permanent capacity and the auction lease guard is dead

`lease_machine` (`tools/registry/machinery.ts:785-811`) appends the machine with
`purchaseCostCents/resaleValueCents/fullConditionValueCents = 0` but never stamps
`leased`, lease expiry, or a return site. `machineryLeaseNight`
(`engine/finance/obligations-night.ts#machineryLeaseNight` 334-379) settles payments
but does not release the asset. `list_machine_auction` checks `machine.leased === true`
(`tools/registry/machinery-auction.ts:44-50`), a field no writer sets anywhere in
`src/`. A lease that starts late in the year can also pay only a few of the 12
monthly instalments inside the 365-day horizon while keeping the capacity.

**Fix.** Stamp `leased: true`, `leaseExpiryYearIndex`, `leaseExpiryDay` in
`src/farmbench/tools/registry/machinery.ts#lease_machine`; add a Night release pass in
`src/farmbench/engine/machinery-system.ts#createMachinerySystem` that removes or
unbinds a leased machine once the expiry ordinal passes, and emits a notice naming the
next enabling tool. Keep the `LEASED_MACHINE` auction guard.

**Regression.** Positive: lease at day 1, confirm 12 scheduled payments and removal
at expiry. Negative: attempt `list_machine_auction` on a leased picker before expiry
and confirm `LEASED_MACHINE`.

---

## SP-04 — High — Winter lay-up does not block hitching

`laidUp` is written by `lay_up_machine` (`tools/registry/machinery-logistics.ts:768-775`)
and the Night pass (`engine/machinery-system.ts:1030-1040`) and read only by
observation (`engine/observe-alerts.ts:931`). It is not checked by
`activateOperationWorkOrder`, `machineCapabilityVerdict`,
`capacityResourcesForState` (`engine/scheduler/capacity.ts:87-93`), or the scheduler's
active-order loop. A laid-up picker can still be activated and work.

**Fix.** Add a `laidUp && layUpYearIndex === state.clock.yearIndex` refusal in
`src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`
(after the grounded check at 118-128) and in
`src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`,
returning a dedicated `MACHINE_LAID_UP` code with `enablingTool` for the un-lay action;
exclude laid-up machines in `capacityResourcesForState`.

**Regression.** Positive: lay up the picker, attempt activation, confirm
`MACHINE_LAID_UP` and an unchanged order. Negative: un-lay (new tool) / next year,
confirm activation succeeds.

---

## SP-05 — High — Scheduled maintenance debit is not the stated 2% + 12,000¢

`machineMaintenanceCostCents` (`engine/machinery.ts:166-172`) is 2% of purchase basis
plus 12,000¢, and `schedule_maintenance` reports that figure
(`tools/registry/machinery.ts:672`). But Night `runScheduledMaintenance`
(`engine/machinery-system.ts:1149-1164`) charges
`max(parts + fixedFee, machineMaintenanceCostCents)` where
`parts = repairQuoteCents(fullConditionValue, 100 − condition)` — a full condition
restoration billed at ~1% of full value per lost point. For a 1,500,000¢ picker at
condition 50 this debits ~762,000¢ instead of 42,000¢, a 18× hidden cash drain.

**Fix.** In `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance`, charge
exactly `machineMaintenanceCostCents(machine)`; if condition restoration is intended
to be a rebuild, cap the condition gain to a published service increment (e.g. to
condition 70) and price that increment explicitly, and make the schedule tool report
the same number.

**Regression.** Positive: schedule service at condition 90, confirm a 42,000¢ debit
and a truthful preview. Negative: schedule at condition 50 with only 100,000¢ cash,
confirm the run succeeds (or fails with a specific `MAINTENANCE_DEFERRED`) rather than
silently charging 762,000¢.

---

## SP-06 — Medium — 500 km service trigger has no live caller

`MACHINE_SERVICE_DISTANCE_KM = 500` and `machineServiceOverdue`
(`engine/machinery.ts:338, 406-408`) are only referenced inside `machinery.ts`. The
odometer is `realism_v1`-only (`engine/machinery-system.ts#applyMachineOdometer`), and
`machineHoursUntilService` counts hours only. The advertised "100 hours **or** 500 km"
service rule is therefore half-implemented for the picker.

**Fix.** Either wire a distance tracker into `applyMachineWear` for all rulesets and
make `runScheduledMaintenance` check `machineServiceOverdue`, or remove the
`MACHINE_SERVICE_DISTANCE_KM` claim from the service surface and document that
implements are hour-only.

**Regression.** Positive: accumulate 500 km on a picker with hours below 100 and
confirm a due-service notice. Negative: confirm no service is due at 499 km / 99 h.

---

## SP-07 — Medium — Fuel reserve enforced mid-tick, not before the order starts

`FUEL_TANK_RESERVE_L = 5` and `fuelBurnAgainstReserve` (`engine/machinery.ts:819,
912-932`) cap burn at `tank − 5` during the machinery tick (`machinery-system.ts:243,
254`); the order pauses only *after* progress. Activation has no fuel gate, and the
picker publishes neither `fuel_l_per_hour` nor `fuel_capacity_l`, so an unfuelled
picker never enters the regime and bypasses the reserve entirely, while a refuelled
one uses fallback 12 L/h and a 100 L tank (`machinery-system.ts:83-90`,
`machinery-logistics.ts#catalogFuelCapacity`).

**Fix.** In `src/farmbench/engine/machinery-system.ts#workOrderFuelBurnL` and
`src/farmbench/tools/registry-work-order-activation.ts`, add a `FUEL_RESERVE_INSUFFICIENT`
pre-flight using projected burn for the order's `areaRateAcH`/acres vs
`lowFuelReserveObservation(machine).usableL`, with `enablingTool: 'refuel'`. Publish a
picker burn rate and capacity in `catalog/data/equipment.json` or document the
tractor-tank assumption explicitly.

**Regression.** Positive: 100 L tank, 20 L projected burn → order starts. Negative:
6 L tank (1 L usable) → `FUEL_RESERVE_INSUFFICIENT`, order stays proposed, no cash
posted.

---

## SP-08 — Medium — Cold-start alert dead from fraction/percent mismatch

`coldStartFailureRisk` returns a fraction 0.25 (`engine/machinery.ts:998-1004`),
stored into `coldStartRiskPct` by `machinery-system.ts:233,251,1097`, but
`engine/observe-alerts.ts:922` tests `>= 25` (percent). The alert never fires, and
`get_machinery_status` reports `0.25` under a `*Pct` field.

**Fix.** Store `coldStartRiskPct = risk * 100` at all three write sites in
`src/farmbench/engine/machinery-system.ts`, or change `observe-alerts.ts:922` to
compare `>= 0.25` and rename the readouts consistently.

**Regression.** Positive: summer diesel on a freezing night yields a
`machine:cold_start` alert naming `refuel`. Negative: winter diesel yields no alert.

---

## SP-09 — Medium — Grounded machine with an active order keeps working

Activation and auto-dispatch check `machineGrounded` (`registry-work-order-activation.ts:118-128`,
`machine-capability.ts:81-92`), but the scheduler's active-order loop checks only
`machine.condition <= 0 || outOfService` (`engine/scheduler/index.ts:567-586`), and
`createMachinerySystem` likewise (159-167). A picker that drops below condition 40
mid-order continues accruing hours and completing passes.

**Fix.** In `src/farmbench/engine/scheduler/index.ts` active-order loop, add
`machineGrounded(machine)` to the pause condition with reason `'machine grounded — service required'`; add the same check in
`src/farmbench/engine/machinery-system.ts#createMachinerySystem` before wear/fuel draw.

**Regression.** Positive: force condition 39 on an active picker order, confirm the
order pauses with the specific reason and an alert naming `repair_machine`. Negative:
condition 40 continues normally.

---

## SP-10 — Medium — No stone ceiling decision support or below-ceiling refusal

`buildObservation` exposes `stoneLoad` only (`engine/observe.ts:527`); there is no
bruise-risk projection, no before/after estimate, and no crop tolerance ceiling.
`STONE_SENSITIVE_CROPS` is a binary set (`engine/soil-grading.ts:173-176`). A
`stone_pick` pass on a field with `stoneLoad === 0` is a no-op **except** that a young
crop stand still takes −3% yield potential (`engine/crop-operations.ts:1188-1203`), so
the prompt's "consequence-free below ceiling" is false.

**Fix.** Add a catalog-backed `stoneCeilingByCrop` and a `stoneBruiseRiskPct(load, crop)`
helper in `src/farmbench/engine/soil-grading.ts`, publish both in
`FieldObservation` (`src/farmbench/engine/observe.ts`), and refuse a stone_pick order
below the ceiling in `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`
with code `BELOW_STONE_CEILING`.

**Regression.** Positive: stony potato field shows before/after stone and bruise risk
and the order proceeds. Negative: field at/below ceiling produces
`BELOW_STONE_CEILING` with no trample penalty.

---

## SP-11 — Low — `buy_machine` / `lease_machine` fallback schema omits `options`

Both handlers read `options`/`optionIds`/`option_ids`
(`tools/registry/machinery.ts:136-166, 344, 713`), but the generated fallback key
sets in `tools/input-schema-fallbacks.json` for `buy_machine` and `lease_machine` do
not include them. `exportToolSchemas` therefore advertises a schema narrower than the
handler surface for factory options.

**Fix.** Regenerate `src/farmbench/tools/input-schema-fallbacks.json` so `buy_machine`
and `lease_machine` include `options`, `optionIds`, `option_ids` (and
`src/farmbench/tools/registry.ts#VALIDATION_ARG_KEYS` picks them up).

**Regression.** Positive: provider-facing schema lists the option keys and an option
purchase posts the option price. Negative: an unknown option id returns
`VALIDATION_ERROR` with no state change.

---

## SP-12 — Low — `potatoBlightQuality` is not a stone/bruise path

The prompt §3 stage 10 links `potatoBlightQuality` to stone/bruise settlement, but
`engine/crop-quality.ts#potatoBlightQuality` accepts late-blight pressure only
(agronomy call at `agronomy.ts:1003`). Stone/bruise reaches settlement through
`stoneBruiseDockagePct` and `stoneQualityFactor` instead. This is documentation/spec
drift, not a broken loop.

**Fix.** Update the audit prompt wording (and any design doc that implies otherwise)
to name `stoneBruiseDockagePct`/`stoneQualityFactor`; no source change required.

**Regression.** Positive: a stony potato lot takes stone dockage at harvest. Negative:
a blight-pressure spike changes `potatoBlightQuality` but not stone dockage.
