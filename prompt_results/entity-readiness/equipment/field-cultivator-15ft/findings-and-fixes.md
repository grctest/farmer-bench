# Findings and fixes — `field_cultivator_15ft`

All findings were formed from current `src/` before consulting prior audits (`source-verified`). No dispatcher probe was run (`runtime not re-probed`). Prior persona audits were read only to confirm no existing ID collision and are `historical`.

## Ranked summary

| ID | Severity | Finding | Stage |
|---|---|---|---|
| FC-01 | High | `till` binding never reliably enforces the cultivator attachment or 150 hp tractor; the implement can till unattached | 2, 11 |
| FC-02 | High | No cultivation working-depth/pass-count setting, no seedbed state, no cultivation calibration seam | 4, 9 |
| FC-03 | High | Catalog 600,000¢ resale anchor is not the engine's persisted basis | 1, 10 |
| FC-04 | High | Lease return is unwired: leased cultivator is never removed and `leased` flag is never stamped | 1, 10 |
| FC-14 | High | Only one machine binds per work order; tractor + implement chain (dual wear/fuel/hp) is unmodeled | 2, 5, 6 |
| FC-05 | Medium | Field capacity uses caller-controlled 6 m/6 kph defaults, not the catalog 4.6 m / 8 kph | 5 |
| FC-06 | Medium | `refuel` manufactures a phantom 100 L tank for the null-capacity implement | 5, 8 |
| FC-07 | Medium | Cold-soak/cold-start loop gated behind fuel regime the stock cultivator never enters | 8 |
| FC-08 | Medium | 100 h / 500 km service is advisory; no auto-due trigger | 6 |
| FC-09 | Medium | Planting does not consume prepared-seedbed state | 4, 9 |
| FC-10 | Medium | Yard repair skill/crew gate skipped when `workerId` omitted | 7 |
| FC-11 | Low | `lay_up_machine` closed schema rejects the `machine_id` alias before normalization | 8 |
| FC-12 | Low | 0.5 h attach/switch time reported but not charged as hours | 2, 5 |
| FC-13 | Low | Completion wear drops the weather multiplier | 6 |

Counts: **C 0 / H 5 / M 6 / L 3**.

---

## FC-01 (High) — `till` can run unattached and below 150 hp

**Evidence.** `machineCapabilityVerdict` (`src/farmbench/engine/scheduler/machine-capability.ts:108-126`) checks fleet-level `till` capability and, for spray/harvest only, the bound implement's capability. `checkMachineConfigure` (`src/farmbench/engine/machinery.ts:463-524`) enforces `requiredPowerHp`/`implementCapabilities` but is reached only when the caller supplies `attachmentId` (`src/farmbench/tools/registry-work-order-activation.ts:764-862`). Without that argument the gate is neutral; binding the cultivator itself (it has `till` capability) also passes with `power_hp: null`.

**Fix.** In `resolveMachineBinding` (`registry-work-order-activation.ts:753-884`), always pass the effective `requiredPowerHp` and `implementCapabilities` for a `till` order, resolving the implement from `machine.attachmentId` or an explicit `attachmentId`; reject `IMPLEMENT_INCOMPATIBLE` with the published hp message when no 150 hp power unit or no cultivator is bound. Mirror the same check in `machineCapabilityVerdict` for dispatch/auto-resume.

- **Positive regression**: `start_work_order(till)` + `configure_machine(machineId=tractor150, attachmentId=field_cultivator_15ft)` + `activate_work_order(machineId=tractor150, attachmentId=field_cultivator_15ft)` → OK and a completed till with soil/weed change.
- **Negative regression**: same order bound to `utility_tractor_75` with the cultivator attached → `IMPLEMENT_INCOMPATIBLE` naming 150 hp; bound with no attachment → `IMPLEMENT_INCOMPATIBLE` naming the missing cultivator; neither mutates field/cash.

## FC-02 (High) — cultivation depth, pass count and seedbed state do not exist

**Evidence.** `WorkOrderEffectData` (`src/farmbench/engine/scheduler/work-orders.ts:86-216`) has no `till_soil` variant; `start_work_order`'s fallback keys (`src/farmbench/tools/input-schema-fallbacks.json`) have no tillage depth/pass key; `applyFieldOperationCompletion` (`src/farmbench/engine/crop-operations.ts:1091-1181`) applies a fixed `weedSeedbank *= 0.9` and ignores settings; `CALIBRATION_KINDS` (`src/farmbench/engine/calibration.ts:35-40`) has no till/depth kind; `applyCalibrationConsequences` (`src/farmbench/engine/machinery-system.ts:620-716`) has no till branch.

**Fix.** Add `{kind:'till_soil', depthCm, passes, ...}` to `WorkOrderEffectData`; validate `0 < depthCm <= 20`, `1 <= passes <= 3` in `createOperationWorkOrder` (`registry-work-orders.ts:184-420`) and expose both keys in the fallback schema; consume them in `applyFieldOperationCompletion` to scale residue retention/weed reduction/compaction relief and persist `seedbedPrepared` + `seedbedQuality` on `FieldState`; add a `cultivator_depth` calibration kind with interval and a `regimeFuelUplift`/settlement consequence; publish the readout in `get_field_status`.

- **Positive regression**: a calibrated depth-15 cm, 1-pass order prepares a seedbed (`seedbedPrepared=true`) and cuts weed seedbank more than a 5 cm pass; planting reads the flag.
- **Negative regression**: `depthCm=0` or out-of-band → `VALIDATION_ERROR`, no order appended; a shallow pass cannot earn the full seedbed/weed effect.

## FC-03 (High) — 600,000¢ catalog anchor is not the engine basis

**Evidence.** Catalog `starting_fleet` row (`equipment.json:937-941`) publishes `resale_value_cents: 600000` at condition 60. `src/farmbench/engine/scenario.ts:42` sets `STARTING_FLEET_VALUE_FACTOR = 0.6` and `:356-364` computes state `resaleValueCents = 600000*60*0.6/100 = 216000` and `fullConditionValueCents = 360000`, re-applying condition and a further 0.6. NAV and sale quotes use these lower numbers (`scoring.ts:461-464`; `machinery.ts:1151-1176`).

**Fix.** Choose one authority: either store the catalog value as the condition-60 figure and drop the second condition multiplication, or keep the factor but expose `catalogResaleAnchorCents` and the derived basis separately in `get_machinery_status` and document the reconciliation in `lat.md/machinery-labor.md`. Add an invariant asserting the derived basis for catalog starting fleet.

- **Positive regression**: `get_machinery_status` for the opening cultivator reports a 600,000¢ anchor and a sale quote reconcilable to it by one published haircut.
- **Negative regression**: a test that buys a used cultivator (630,000¢/condition 58) and immediately sells it cannot produce a gain; NAV never double-discounts condition.

## FC-04 (High) — leased cultivator is never returned

**Evidence.** `lease_machine` (`src/farmbench/tools/registry/machinery.ts:785-811`) mints a machine with `resaleValueCents: 0` but never sets `leased: true`; it returns `leaseExpiryYearIndex/Day` only in tool data (`:834-835`). `machineryLeaseNight` (`src/farmbench/engine/finance/obligations-night.ts:335-383`) settles payments but has no expiry sweep. No reader of `leaseExpiryYearIndex/Day` exists anywhere in `src/`; the auction `LEASED_MACHINE` guard (`machinery-auction.ts:44-50`) therefore never fires.

**Fix.** Stamp `leased: true`, `leaseExpiryYearIndex`, `leaseExpiryDay` on the persisted machine in `lease_machine.invoke`; add a Night sweep in `machineryLeaseNight` that removes leased machines whose expiry ordinal has passed (with a `MACHINE_LEASE_RETURNED` notice), and make `sell_machine`/`list_machine_auction` reject leased machines via `machine.leased`.

- **Positive regression**: lease the cultivator at day 1, after 12 months the machine disappears from NAV and a return notice is posted.
- **Negative regression**: attempting to auction a leased machine before expiry → `LEASED_MACHINE`, no ledger mutation; no double rent posting.

## FC-14 (High) — tractor + implement chain is not modeled

**Evidence.** `WorkOrderState.machineId` is a single id (`work-orders.ts:277`); `createMachinerySystem` finds one operating machine by `machineId` and applies wear/fuel/breakdown only to it (`machinery-system.ts:159-260`); `postWorkOrderCosts` charges one burn (`scheduler/index.ts:1566-1585`). `configuredAttachmentId` is a read-only label used by `weed` tool selection only (`crop-operations.ts:1051-1060`).

**Fix.** Add `powerUnitId` alongside `machineId` to work orders (default resolved from the bound implement's `required_power_hp`), apply wear to both machines, charge tractor diesel at its catalog `fuel_l_per_hour` and leave the implement's `fuel_capacity_l: null` respected, and gate capability on the pair.

- **Positive regression**: a `till` order bound to tractor150 + cultivator wears both; fuel is charged only to the tractor at its rate; condition-60 cultivator reduces `areaRateAcH` via `machineWorkRateFactor`.
- **Negative regression**: binding only the cultivator without a tractor → rejection; binding only a 75 hp tractor → rejection; no double fuel.

## FC-05 (Medium) — capacity ignores the 4.6 m catalog width

**Evidence.** `createOperationWorkOrder` uses `implementWidthM: numberArg(input,'implementWidthM',6)` and `speedKmh: numberArg(input,'speedKmh',6)` (`registry-work-orders.ts:316-326`); `planOperation` derives passes/area rate from these (`physics.ts:66-78`). The catalog 4.6 m width (`equipment.json:336`) has no consumer in this path; `SWITCH_TRAVEL_KMH = 8` (`machinery.ts:436`) applies only to attachment travel.

**Fix.** Resolve `implementWidthM` from the bound cultivator catalog entry at order creation/activation and ignore or range-check caller overrides; use the catalog working speed (or the documented 8 kph) for field travel in the plan.

- **Positive regression**: a till order on a 40 m field with the 4.6 m cultivator yields `passes = ceil(40/4.6) = 9` and the matching acres/hour.
- **Negative regression**: caller `implementWidthM=30` → normalized to 4.6 or `VALIDATION_ERROR`, not a 5× output.

## FC-06 (Medium) — phantom fuel tank on a tractor-drawn implement

**Evidence.** `fuelCapacityFor` correctly returns null for the cultivator (`machinery-system.ts:407-413`), but `refuel` uses `machine.fuelCapacityL ?? catalogFuelCapacity(...) ?? defaultFuelCapacityL()` (`machinery-logistics.ts:240-243`) and `defaultFuelCapacityL('tillage') = 100` (`machinery.ts:953-968`). This puts the cultivator into the fuel regime, where `workOrderFuelBurnL` burns 12 L/h and cold exposure applies.

**Fix.** In `refuel.invoke`, reject any machine whose catalog `fuel_capacity_l` is null with `NO_ONBOARD_TANK` (and point to `machineId` of the tractor); remove the `defaultFuelCapacityL()` fallback for implements.

- **Positive regression**: `refuel(machineId=tractor150, litres=500, grade=winter)` succeeds with a 2% bulk tier.
- **Negative regression**: `refuel(machineId=cultivator)` → `NO_ONBOARD_TANK`, no `fuelTankL`/ledger change; only the tractor's diesel is charged for the pass.

## FC-07 (Medium) — cold-start/cold-soak loop inaccessible to the stock cultivator

**Evidence.** `applyMachineColdExposure` early-returns when `fuelTankL === undefined` (`machinery-system.ts:1087`); the starting cultivator has no tank (`scenario.ts:348,365-371`). `coldStartFailureRisk` is added to breakdown only inside the `inRegime` branch (`machinery-system.ts:181-217`).

**Fix.** Decouple cold exposure and cold-start risk from the fuel regime: apply them to every serviceable machine unless `laidUp` for the year, keyed to seed weather, with the existing 8%/night and 6-night caps.

- **Positive regression**: an unstored cultivator on six freezing nights loses ≤8%/night and stops after six; `lay_up_machine` before the freeze prevents all loss.
- **Negative regression**: a laid-up cultivator has no `MACHINE_COLD_EXPOSURE` notice and unchanged condition/resale across the year boundary.

## FC-08 (Medium) — service due at 100 h / 500 km is advisory only

**Evidence.** `machineServiceOverdue` (`machinery.ts:405-408`) and `machineHoursUntilService` (`:155-163`) are read by `get_machinery_status`, but `runScheduledMaintenance` (`machinery-system.ts:1139-1235`) only processes machines with `maintenanceScheduled: true`. No helper calls `machineServiceOverdue` to raise a due notice or gate dispatch; the 500 km element is `realism_v1`-only (`machinery.ts:1375-1390`).

**Fix.** Emit a `SERVICE_DUE` notice when `machineHoursUntilService <= 0` (or odometer ≥500 km) and either auto-schedule at Night or gate binding with `activate_work_order` naming `schedule_maintenance`.

- **Positive regression**: after 100 engine-hours the status shows `dueInHours: 0` and a notice names `schedule_maintenance`; Night service posts 2% of value + 12,000¢ once.
- **Negative regression**: insufficient cash at Night defers service with `MAINTENANCE_DEFERRED` and no condition/ledger corruption.

## FC-09 (Medium) — planting ignores the prepared seedbed

**Evidence.** `plantingSeedbedFactor` (`src/farmbench/engine/crop-interventions.ts:46-76`) reads `saturation`, planter depth, target population and downforce; the settlement call site (`src/farmbench/engine/crop-completion.ts:587-592`) passes only `field.soil.saturation`. No read of `lastTillageYearIndex`, `compaction`, `residueKgHa` or a seedbed flag.

**Fix.** After FC-02 persists `seedbedQuality`/`seedbedPrepared`, multiply establishment by a bounded seedbed factor in `plantingSeedbedFactor` and expose the applied factor in the planting result for observability.

- **Positive regression**: planting a tilled, seedbed-prepared field yields higher establishment than an untilled control at identical depth/population/weather.
- **Negative regression**: a stale (previous-year) seedbed flag gives no current-year bonus; an unworked field uses the baseline.

## FC-10 (Medium) — yard repair skill/crew gate is soft

**Evidence.** In `repair_machine.invoke`, `found.skill < 0.5` and `REPAIR_YARD_LABOUR_HOURS = 4` are applied only when `workerId` names a hired worker (`machinery-repair.ts:84-116,203-216`); omitted `workerId` selects `W-owner` with no skill check and no fatigue/pay accrual.

**Fix.** Require `workerId` for `vendor: 'yard'` (return `WORKER_REQUIRED` otherwise), or apply the skill/fatigue gate to the owner through the existing owner-work capacity path.

- **Positive regression**: yard repair with a skill-0.7 hand consumes 4 hours, pays overtime and halves cash.
- **Negative regression**: yard repair with skill 0.3 or no worker → `INSUFFICIENT_SKILL`/`WORKER_REQUIRED`, no parts or cash mutation.

## FC-11 (Low) — `lay_up_machine` schema rejects `machine_id`

**Evidence.** `layUpToolEntry` declares a hand-written schema `{type:'object', additionalProperties:false, properties:{machineId}}` (`machinery-logistics.ts:714-720`). The dispatcher validates with `validationInputSchema ?? inputSchema` *before* `normalizeToolArgKeys` (`dispatcher.ts:1169-1179` vs `:1385-1389`), while `TOOL_ARG_ALIASES` maps `machine_id → machineId` (`registry-types.ts:206-213`).

**Fix.** Add `machine_id` (and `dry_run` if the domain accepts it) to the hand-written schema, or normalize arguments before validation.

- **Positive regression**: `lay_up_machine({machine_id:'M-010'})` posts 8,500¢ and stamps `layUpYearIndex`.
- **Negative regression**: `lay_up_machine({bogus:1})` → `VALIDATION_ERROR`, no cash change.

## FC-12 (Low) — attach/switch hours are reported but not charged

**Evidence.** `checkMachineConfigure` returns `switchHours = 0.5` on attachment change (`machinery.ts:514-523`), but `configure_machine` and activation only add `switchKm` to order distance (`machinery-configure.ts:361-391`; `registry-work-order-activation.ts:642-654`); no phase-hour budget or operator-hour charge occurs.

**Fix.** Deduct `switchHours` from the dispatch field-hours budget or post a bounded labour cost for the changeover, and persist a `switchHoursCharged` stamp to prevent repeats.

- **Positive regression**: attaching the cultivator to an active order consumes 0.5 operator-hours and 4 km of travel, reflected in `get_action_capacity`.
- **Negative regression**: re-previewing the same pairing without a change charges zero time/distance.

## FC-13 (Low) — completion wear drops weather context

**Evidence.** `applyMachineWear` at `scheduler/index.ts:1597-1600` passes only `{hours, wearFactor:0.5}`; the per-tick pass at `machinery-system.ts:218-249` passes the full `MachineWeatherContext`. Mud/frozen multipliers therefore affect only one of the two wear writes.

**Fix.** Pass the same `workWeatherContext`/`forcedWorkWeatherContext` used for fuel pricing into the completion wear call, or remove the duplicate completion wear write and rely on the per-tick system exclusively.

- **Positive regression**: a forced pass on saturated ground records the ×2.5×1.5 wear and `mudWorkHours` once.
- **Negative regression**: a normal pass on trafficable ground leaves `weatherWearDeltaPct` unchanged.

## Evidence-class note

- `source-verified`: every finding and fix location above, re-derived from current `src/`.
- `committed-artifact`: published reference/NAV figures referenced in Stage 12 only.
- `historical`: prior persona audits consulted only for ID hygiene.
- `runtime-probed`: none — dispatcher probes were not authorized.
