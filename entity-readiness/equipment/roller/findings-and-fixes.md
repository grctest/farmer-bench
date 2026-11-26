# Findings and fixes — roller

All findings are **source-verified** against current `src/` on this session's date. No runtime probe was run, so no finding claims dispatcher success. Severity follows prompt §6: Critical (core-loop blocker / state corruption / harness crash / money mint), High (dead advertised capability, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/doc/helper drift).

Counts: **Critical 1, High 3, Medium 6, Low 3** (13 total).

---

## R-01 — Critical — free, unlimited condition restoration via `calibrate_equipment` with no `kind`

`calibrate_equipment` accepts an empty `kind` and, in that branch, raises condition by 1 through the canonical resale-write site with **no cash posting, no parts, no labour and no ledger entry**. Calling it repeatedly restores a worn or grounded roller to 100 condition for free, inflating `resaleValueCents` (and NAV) and bypassing both `repair_machine` economics and scheduled maintenance cost. This is an economically exploitable mint of asset value and a bypass of the breakdown/grounding loop.

Evidence: `src/farmbench/tools/registry/machinery-logistics.ts:64-75` (`kindRaw.length === 0` branch), `src/farmbench/engine/machinery.ts:286-298` (`withRecomputedResale`), `src/farmbench/engine/scoring.ts:461-463` (NAV sums `resaleValueCents`).

**Fix:** In `calibrateToolEntry.invoke` (`machinery-logistics.ts:50-75`), reject an empty `kind` for any machine that has a published calibration routine domain, or route the no-kind touch-up through `dealerRepairQuoteCents` + `applyEffects` (repairs debit / cash credit) and a non-zero crew-hour charge; gate it on `!machineGrounded` and at most once per machine per day.

**Positive regression:** After wearing a roller to condition 60, `calibrate_equipment({machineId})` returns `VALIDATION_ERROR` or posts a priced repair; condition rises only when cash is debited and the ledger remains balanced.
**Negative regression:** Two consecutive no-kind calls on the same machine in one day cannot raise condition twice or change `resaleValueCents` without a matching cash debit; an exhausted/grounded machine cannot be restored for free.

---

## R-02 — High — `lease_machine` does not persist lease state; leased roller becomes free permanent capacity and the auction lease guard is dead

The `lease_machine` handler builds the machine object without `leased: true`, `leaseExpiryYearIndex` or `leaseExpiryDay`, although `MachineState` declares all three and `auctionToolEntries` refuses to list `machine.leased === true`. The result `data` carries `leased: true` and the expiry, but nothing is persisted. Consequences: (a) `get_machinery_status` cannot distinguish a leased roller from an owned one; (b) the `LEASED_MACHINE` auction guard never fires for a machine acquired through this tool; (c) no night path consumes a lease expiry, so the roller remains in the fleet as zero-basis permanent capacity after the 12-month term while the scheduled rents still run.

Evidence: `src/farmbench/tools/registry/machinery.ts:785-811` (machine literal omits lease seam), `src/farmbench/tools/registry/machinery.ts:821,834-835` (values only in `data`), `src/farmbench/engine/state/land-state.ts:40-42` (declared fields, no writer), `src/farmbench/tools/registry/machinery-auction.ts:44-50` (dead guard), `src/farmbench/tools/registry/machinery.ts:762-779` (scheduled payments only).

**Fix:** Spread `leased: true`, `leaseExpiryYearIndex: expiryYearIndex` and `leaseExpiryDay: expiryDay` into the persisted `machine` literal at `machinery.ts:785-811`; add a Night pass that, on `>= leaseExpiryDay`, either removes the machine (and any work-order binding) or re-charges a renewal, and have `get_machinery_status` project `leased`/expiry.

**Positive regression:** Lease a roller, then `list_machine_auction` returns `LEASED_MACHINE`; `get_machinery_status` shows `leased: true` and the expiry; after the expiry tick the machine is no longer dispatchable without a renewal payment.
**Negative regression:** Buying (not leasing) the same model leaves `leased` absent and the auction listing succeeds; a rejected/insufficient-cash lease leaves no machine and no scheduled payments.

---

## R-03 — High — a `roll` work order can be activated with no roller attached and no 75 hp check

`createOperationWorkOrder` admits `roll` because it is in `WORK_ORDER_OPERATIONS`. At activation, `resolveMachineBinding` treats `attachmentId` as optional; when absent, `attachmentRec` is undefined, so `checkMachineConfigure` skips both `required_power_hp` (75) and `implementCapabilities` (`roll`) checks. The scheduler's `machineCapabilityVerdict` only tests **fleet-wide** capability (`some catalog machine can roll`), so a bare tractor or any machine can execute a roll pass. The 0.5 h attach / 8 kph travel math in `checkMachineConfigure` is therefore bypassable in the exact case the entity audit cares about.

Evidence: `src/farmbench/engine/scheduler/work-orders.ts:16-39` (`roll` admitted), `src/farmbench/tools/registry-work-orders.ts:197-199` (operation gate), `src/farmbench/tools/registry-work-order-activation.ts:764-776,852-869` (optional attachment, skipped checks), `src/farmbench/engine/machinery.ts:483-509` (checks gated on `nextAttachmentId`/`implementCapabilities`), `src/farmbench/engine/scheduler/machine-capability.ts:107-118` (fleet-wide capability).

**Fix:** In `resolveMachineBinding` (`registry-work-order-activation.ts:764`), make `attachmentId` required when `order.operation === 'roll'`, resolve it to the catalog `roller` entry, and pass its `required_power_hp`/`capabilities` unconditionally to `checkMachineConfigure`. In `machineCapabilityVerdict`, replace the fleet-wide `fleetCaps.has(operation)` with a check that `machine.equipmentId` (or `order.configuredAttachmentId`) resolves to an entry whose `capabilities` include `roll`.

**Positive regression:** Activating a `roll` order with a 75 hp tractor + roller attaches and charges 0.5 h / 4 km; activating it with a <75 hp tractor or without a roller returns `IMPLEMENT_INCOMPATIBLE`.
**Negative regression:** A `roll` order bound to a tractor that owns no roller cannot be auto-dispatched by the Night scheduler, even though another machine in the catalog can roll.

---

## R-04 — High — rolling does not move crusting/emergence state; the establishment bonus it writes is orphaned

`applyFieldOperationCompletion` on `roll` applies a flat `yieldPotentialPerAcre × 1.025` (or `× 0.97` when wet), a residue `× 0.9` haircut, and stamps `field.establishmentBonusPct`. It never touches `crustRain48hMm`, `stand.crustLossPct`, `emergedPlantsPerAcre` or `crustingStandFactor`/`crustingEmergenceLossFraction`, which continue to be recomputed nightly from rain and texture. The stamped `field.establishmentBonusPct` is read only by observability and invariants: plant settlement calls `establishmentBonusPct({rollInWindow: false, priorBonusPct: field.transplantBonusPct ?? 0})`, so the roll leg is hard-coded off and a prior roll payment never reaches emergence. The advertised seed-to-soil/crusting mechanism is a yield multiplier, not a crusting-state change.

Evidence: `src/farmbench/engine/crop-operations.ts:1216-1276`, `src/farmbench/engine/timing-curves.ts:194,363,837` (`ROLL_WINDOW_DAYS = 5`), `src/farmbench/engine/crop-completion.ts:570-574,732`, `src/farmbench/engine/yield.ts:440-468` (`ROLL_BONUS_LEG`), `src/farmbench/engine/agronomy.ts:1258` (nightly `crustLossPct` writer), `src/farmbench/engine/crop-zones.ts:1284-1291`.

**Fix:** In the `roll` branch of `applyFieldOperationCompletion`, reduce `stand.crustRain48hMm`/`crustLossPct` when `earnsBonus` (and increase it when `crustPenalty`), and write the bonus into `field.transplantBonusPct` (or have `applyCropWorkOrderCompletion` pass `rollInWindow` derived from `field.lastRollYearIndex/lastRollDay` and `priorBonusPct: field.establishmentBonusPct ?? field.transplantBonusPct ?? 0`).

**Positive regression:** A post-sowing roll inside the 5-day window on fit soil lowers `crustLossPct` and raises `emergedPlantsPerAcre`/establishment; `get_replant_advice` and the observation show before/after risk.
**Negative regression:** Rolling wet ground raises crust loss and does not earn the bonus; a second roll on the same stand cannot double-credit the +2.5% leg.

---

## R-05 — Medium — laid-up roller can still be hitched and worked

`applyMachineLayUp` stamps `laidUp`/`layUpYearIndex` and the `lay_up_machine` tool charges 8500¢, but neither `machineCapabilityVerdict`, the queued dispatch filter, nor the active-order revalidation in `runScheduler` checks `laidUp` for the current year. A laid-up roller therefore remains dispatchable mid-winter with no activation/undo path, while cold-soak protection is still granted.

Evidence: `src/farmbench/engine/machinery-system.ts:990-1057`, `src/farmbench/tools/registry/machinery-logistics.ts:705-790`, `src/farmbench/engine/scheduler/machine-capability.ts:68-104`, `src/farmbench/engine/scheduler/index.ts:567-586,698-710`.

**Fix:** Add `if (machine.laidUp === true && machine.layUpYearIndex === completedClock.yearIndex) return false/` in `machineCapabilityVerdict` and mirror the check in the active-order branch of `runScheduler`, emitting a `MACHINE_LAID_UP` pause with an `enablingTool` for the reversal. Implement the reversal (clear `laidUp` on a priced un-lay-up tool) so recovery exists.

**Positive regression:** After `lay_up_machine`, activating/auto-dispatching a roll order returns `MACHINE_LAID_UP` until an explicit un-lay-up action clears the stamp.
**Negative regression:** A machine laid up in year 0 is dispatchable again in year 1 without a stale stamp; a machine that was never laid up is unaffected.

---

## R-06 — Medium — grounded condition is not re-checked on already-active orders

`machineGrounded` (<40) gates queued dispatch via `machineCapabilityVerdict`, but the per-tick active-order branch only rejects `condition <= 0` or `outOfService`. A roller that crosses below 40 while an order is active keeps progressing (at the degraded 0.8 work-rate factor) instead of pausing until serviced.

Evidence: `src/farmbench/engine/machinery.ts:400-403`, `src/farmbench/engine/scheduler/machine-capability.ts:81-92`, `src/farmbench/engine/scheduler/index.ts:567-586,598-602`.

**Fix:** In `runScheduler`'s active-order machine check (`index.ts:567`), call `machineCapabilityVerdict(state, order, machine, capabilityCatalog)` (constructed once as at `index.ts:691`) and pause on `!ok`, so grounding is enforced on every tick, not only at dispatch.

**Positive regression:** A roller wearing to 39 while active pauses with `grounded_until_serviced`; after `schedule_maintenance` runs at Night and condition returns to 100, `activate_work_order` resumes it.
**Negative regression:** A roller at condition 70 continues uninterrupted; a paused order is not cancelled by the ground check alone.

---

## R-07 — Medium — yard repair skill and 4 crew-hours are bypassable by omitting `workerId`

`repair_machine` applies the `skill >= 0.5` gate and `updateWorkerDay(4 h)` only when a named hired `workerId` is provided. With no `workerId` (or `W-owner`), `worker` stays undefined: the half-cash yard price is still granted, but neither the skill gate nor the 4 crew-hours/pay accrual is applied. This undercuts the advertised "yard repair at half cash with operator skill ≥0.5 and 4 crew-hours".

Evidence: `src/farmbench/tools/registry/machinery-repair.ts:24-25,84-116,193-216`.

**Fix:** In `repairToolEntries` (`machinery-repair.ts:84-116`), resolve the operator from `workerId` **or** the bound work-order operator **or** `W-owner`, apply the `>= 0.5` skill check to that resolved operator (using owner wellbeing/skill from state), and charge `REPAIR_YARD_LABOUR_HOURS` to the owner seam (fatigue) when no hired worker is named.

**Positive regression:** Yard repair with a 0.4-skill operator is rejected `INSUFFICIENT_SKILL`; with a qualified operator, 4 hours of pay/fatigue are posted and cash is debited half the quote.
**Negative regression:** Omitting `workerId` cannot obtain half-price repair without the skill gate and labour cost; a rejected quote consumes no spare-parts lot and no cash.

---

## R-08 — Medium — `refuel` manufactures a tank for a null-capacity implement and creates a fake fuel/cold regime

The catalog marks the roller `fuel_capacity_l: null` ("implements that burn via the tractor"). The engine's `fuelCapacityFor` correctly returns `null` for such implements, but the `refuel` tool falls back to `defaultFuelCapacityL()` (100 L), stamping `fuelTankL`/`fuelCapacityL`. That silently pulls the roller into the fuel regime, enabling reserve notices, cold-start risk and nightly cold-exposure loss, while the fuel burn is priced by a kind fallback of 12 L/h rather than a catalog rate.

Evidence: `src/farmbench/tools/registry/machinery-logistics.ts:240-243,506-526`, `src/farmbench/engine/machinery-system.ts:400-413,378-397,1086-1088`, `src/farmbench/catalog/data/equipment.json` (`roller.fuel_capacity_l: null`).

**Fix:** In `refuel` (`machinery-logistics.ts:240`), use the engine's `fuelCapacityFor(machine.equipmentId, context?.catalog)` and return `NO_TANK`/`IMPLEMENT_NO_TANK` when it is `null`, instead of `defaultFuelCapacityL()`. If tractor-burn accounting is desired, attribute burn to the tractor's tank rather than minting one on the roller.

**Positive regression:** `refuel({machineId: roller})` returns `IMPLEMENT_NO_TANK`; a tractor with a catalog tank refuels normally.
**Negative regression:** A roller that was never refuelled takes no fabricated cold-exposure loss and emits no `FUEL_RESERVE_LOW` notice; an already-refuelled roller (legacy state) is not silently drained.

---

## R-09 — Medium — the 500 km service interval is unwired and service is not automatic or binding

`MACHINE_SERVICE_DISTANCE_KM = 500` has no callers anywhere in `src/`; `machineServiceOverdue` checks hours only, and `recordMachineDistanceKm` is `realism_v1`-only. `runScheduledMaintenance` acts only when `maintenanceScheduled === true` (set manually by `schedule_maintenance`); an overdue roller is not grounded — it only gets a deadline alert naming `schedule_maintenance`. So "service due at 100 engine-hours or 500 km" is half-implemented and optional.

Evidence: `src/farmbench/engine/machinery.ts:338,405-408,1375-1390`, `src/farmbench/engine/machinery-system.ts:1139-1234,973-988`, `src/farmbench/tools/registry/machinery.ts:639-676`, `src/farmbench/engine/observe-alerts.ts:717-728`.

**Fix:** Either wire a distance meter into `machineServiceOverdue` for rollers (and a Night odometer in `standard` if required) or remove the 500 km claim and document that roller service is hours-only. Separately, make overdue service a dispatch gate in `machineCapabilityVerdict` or auto-enqueue a free `schedule_maintenance` intent with a priced Night execution.

**Positive regression:** After 100 engine-hours, the roller cannot be dispatched until service posts; a Night maintenance run resets `lastServiceEngineHours` and debits 2% + 12000¢.
**Negative regression:** A serviced roller (hours since service < 100) is unaffected; a machine with no odometer seam does not crash the service check.

---

## R-10 — Low — `leaseMachineCostCents` is readout-only, not the lease authority

`leaseMachineCostCents` is called only to populate `data.totalLeaseCents` in the result. The actual month-1 debit and 11 scheduled payments derive from `monthlyCents` computed locally, so the helper does not govern the obligation it advertises.

Evidence: `src/farmbench/engine/equipment-acquisition.ts:70-76`, `src/farmbench/tools/registry/machinery.ts:721-725,741-779,823`.

**Fix:** Compute `monthlyCents` from `leaseMachineCostCents(baseMonthlyCents + optionShare, 1)` (or rename the helper to `leaseTotalCents` and call it once for both the schedule and `totalLeaseCents`).

**Positive regression:** Changing the helper's rate changes both the ledger postings and the reported total; the 12 scheduled payments sum to `totalLeaseCents`.
**Negative regression:** A zero-month lease cannot post a negative or free obligation; no partial payment is scheduled on rejection.

---

## R-11 — Low — `get_machinery_status` does not disclose lease state or expiry

The status read projects condition, hours, service, grounding, fuel, lay-up and valuation, but not `leased`, `leaseExpiryYearIndex` or `leaseExpiryDay`; combined with R-02 the agent cannot discover that a roller is leased or when it reverts.

Evidence: `src/farmbench/tools/registry/machinery.ts:239-300`, `src/farmbench/engine/state/land-state.ts:40-42`.

**Fix:** Add `leased: machine.leased === true`, `leaseExpiryYearIndex: machine.leaseExpiryYearIndex ?? null`, `leaseExpiryDay: machine.leaseExpiryDay ?? null`, and a `leaseRemainingDays` readout to the per-machine projection.

**Positive regression:** After leasing, `get_machinery_status` reports `leased: true` and the expiry day; a bought roller reports `leased: false`.
**Negative regression:** A machine with no lease seam reports nulls and does not throw.

---

## R-12 — Medium — an out-of-window or no-stand roll is a silent no-op beyond the residue haircut

When `inWindow` is false (no stand, mature/failed stand, or > `ROLL_WINDOW_DAYS = 5` days after planting), the `roll` branch still applies `residueKgHa × 0.9` and stamps roll dates but applies no yield/crusting consequence and no rejection. The agent pays fuel, wear and attach time for a pass whose advertised purpose is unmet, with no explicit refusal or reason.

Evidence: `src/farmbench/engine/crop-operations.ts:1224-1246,1246-1276`, `src/farmbench/engine/timing-curves.ts:837`.

**Fix:** In `createOperationWorkOrder`/`applyFieldOperationCompletion`, return a specific code (e.g. `ROLL_WINDOW_CLOSED`, with `enablingTool` and the window bounds) when a stand exists and the pass is outside the window, or emit a priced consequence for the out-of-window pass with a disclosed reason in `buildObservation`.

**Positive regression:** Rolling on day planting+6 returns `ROLL_WINDOW_CLOSED` with the window and enabling tool; rolling on day planting+3 produces the disclosed bonus.
**Negative regression:** A roll on a field with no stand (seedbed firming before planting) is either explicitly allowed with a disclosed pre-plant effect or explicitly refused — never silently different.

---

## R-13 — Low — `calibrate_equipment kind='tyres'` can stamp a fake roller overdue

`CALIBRATION_KINDS` deliberately excludes roller, but `calibrate_equipment` will stamp any of the four kinds on any machine. Stamping `tyres` on the roller makes `applyCalibrationConsequences` emit `TYRES_UNCALIBRATED` on roll orders after 365 days and inflates fuel burn via `regimeFuelUplift`, presenting a calibration routine the implement does not have.

Evidence: `src/farmbench/engine/calibration.ts:34-63`, `src/farmbench/tools/registry/machinery-logistics.ts:76-90,143-154`, `src/farmbench/engine/machinery-system.ts:464-489,703-713`.

**Fix:** In `calibrateToolEntry.invoke`, cross-check `kind` against the machine's catalog `capabilities`/`kind` (roller admits no calibration kind) and return `CALIBRATION_NOT_APPLICABLE` with the valid kinds for that machine.

**Positive regression:** `calibrate_equipment({machineId: roller, kind: 'tyres'})` returns `CALIBRATION_NOT_APPLICABLE`; `calibrate_equipment({machineId: planter, kind: 'planter'})` still stamps.
**Negative regression:** A roller with no calibration stamp never emits `TYRES_UNCALIBRATED` on a roll order and takes no phantom fuel uplift.
