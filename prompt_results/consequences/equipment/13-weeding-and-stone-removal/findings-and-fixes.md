# Findings and fixes - weeding and stone removal

Every finding is **source-verified** against the current tree unless labelled
otherwise. No runtime probe was authorized, so none is claimed.

## Resolved since prior audit

The previous report in this folder is historical. Checked against current
source:

- **F-13-01 - No calibration kind applicable to the weeder or stone picker -
  STILL OPEN.** Current evidence: `machinery-logistics.ts#calibrationKindsForMachine`
  `byKind` still has no `weeder` or `stone_picker` entry (and `byId` none), so
  `calibrate_equipment` returns `CALIBRATION_NOT_APPLICABLE` with empty
  `validKinds`. In addition, `machinery-system.ts#applyCalibrationConsequences`
  has no weed or stone branch at all, so even a stamp could not reach the weed
  seedbank or crop-injury settlement. No implementing source symbol exists.
- **F-13-02 - All three implements are non-opening - STILL OPEN for the
  weeder/row hoe; SUPERSEDED for the stone picker.** Current evidence:
  `equipment.json#starting_fleet` contains `utility_tractor_75` but none of
  `stone_picker`, `mechanical_weeder`, `row_hoe`; `machineCapabilityVerdict`'s
  mounted-implement gate requires an attachment for `weed`, but not for
  `stone_pick` (see F-13-04). The prior statement "each needs a purchase plus a
  compatible tractor" is therefore false for the stone picker today.
- **F-13-03 - One stone class removed per pass regardless of load/condition -
  STILL OPEN.** Current evidence: `crop-operations.ts#applyFieldOperationCompletion`
  stone branch computes `picked = max(0, min(3, stoneLoad) - 1)` with no
  condition, width or hours input; `scheduler/zone-commit.ts` repeats the same
  final-zone rule.

Prior matrix claims corrected (historical, not numbered findings): fouling does
**not** refuse until a paid cleanout in current source (F-13-06), and the
machine spill cleanup is **not** reachable (F-13-07).

## Critical

None.

## High

### F-13-04 - High - `stone_pick` runs without owning or attaching a stone picker

- **File/symbol**:
  - `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`
    - `mountedOperation` is `till | roll | weed` only, so `stone_pick` has no
    mounted-implement requirement; the attachment capability check (later in
    the same function) only runs when an attachment exists.
  - `src/farmbench/tools/registry-work-order-activation.ts#resolveMachineBinding`
    - `tractorImplement`/`needsTractorImplement` are computed only for `till`
    and `roll`.
  - `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`
    - no attachment requirement for `stone_pick`; `planOperationCapacity`
    falls back to caller/default 6 m and 6 kph when no implement row resolves.
  - `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`
    - the stone branch decrements `stoneLoad` unconditionally.
- **Caller chain**: `start_work_order {operation:'stone_pick', fieldId:'F-001'}`
  -> `createOperationWorkOrder` (passes the `BELOW_STONE_CEILING` check) ->
  `activate_work_order {id, machineId:'utility_tractor_75', operatorId:'W-owner'}`
  -> `activateOperationWorkOrder` -> `resolveMachineBinding` (no attachment
  required) -> `machineCapabilityVerdict` (`fleetCaps` contains `stone_pick`
  from the catalog, no mounted gate) -> scheduler dispatch -> completion ->
  stone branch.
- **Persisted before/after**: `field.stoneLoad 3 -> 2` (or 1 -> 0) with no
  owned or attached `stone_picker`; tractor `condition`/`engineHours` fall; no
  picker wear. Harvest `stoneDamageProbability` falls from 0.3 to 0.2 and
  `stoneBruiseDockagePct` from 0.12 to 0.08.
- **Ledger/NAV effect**: avoids a 1,500,000c purchase (or 33,750c/month lease;
  787,500c used) while posting only tractor fuel/wear. The stone NAV write-down
  (`environmentalQualityBreakdown`, up to 15% of the soil-quality component)
  shrinks with no capital cost. Work is planned at 6 m / 6 kph rather than the
  picker's 2.4 m / 3 ac/h.
- **Evidence class**: source-verified.
- **Exact fix**: make the implement requirement catalog-derived, not a
  hard-coded operation list: in `machineCapabilityVerdict`, require an
  attachment whenever every catalog row carrying `order.operation` has
  `mount: 'tractor'` (this covers `stone_pick`, `weed`, `till`, `roll` and
  future implements uniformly), and add the same rule to
  `resolveMachineBinding`. As a second line, refuse the stone completion branch
  unless the resolved working implement has the `stone_pick` capability.
- **Regressions**:
  - Negative: `start_work_order` then `activate_work_order` for `stone_pick` on
    `utility_tractor_75` with no attachment -> `IMPLEMENT_INCOMPATIBLE`; no
    `stoneLoad` change and no wear posting.
  - Negative: attaching `planter_8row` to a stone-pick order ->
    `IMPLEMENT_INCOMPATIBLE`.
  - Positive: with an owned `stone_picker` attached, activation succeeds,
    `stoneLoad 3 -> 2`, and the picker (not the tractor) takes implement wear.

## Medium

### F-13-01 - Medium - No calibration kind or calibration settlement for weeder/row hoe/stone picker

- **File/symbol**: `src/farmbench/tools/registry/machinery-logistics.ts#calibrationKindsForMachine`
  (`byKind` has no `weeder`/`stone_picker`; `byId` has no row for the three
  equipment ids); `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`
  (no weed/stone branch); `src/farmbench/engine/crop-operations.ts` weed and
  stone branches (never read `calibrationOverdue`).
- **Caller chain**: `calibrate_equipment {machineId, kind:'cultivator_depth'}`
  -> `calibrateToolEntry` -> `calibrationKindsForMachine` -> `[]` ->
  `CALIBRATION_NOT_APPLICABLE`. No stamp is written, so
  `calibrationOverdue('cultivator_depth', undefined, now)` can never be priced
  on these implements.
- **Persisted before/after**: `machine.calibrationDays.cultivator_depth` stays
  absent forever; no worker hours or pay accrue; `mechanicalSeedbankAfter`
  receives no calibration term.
- **Ledger/NAV effect**: none - the upkeep path is unreachable, so there is no
  debit and no recovery.
- **Evidence class**: source-verified (prior finding still open).
- **Exact fix**: add `weeder: ['cultivator_depth']` and
  `stone_picker: ['cultivator_depth']` to `byKind` (or introduce dedicated
  `mechanical_weeder`/`stone_picker` calibration kinds), then consume the stamp:
  in the weed branch scale efficacy by a `calibrationOverdue` factor and emit a
  notice, and in the stone branch scale removed class/wear. Add the matching
  branch in `applyCalibrationConsequences`.
- **Regressions**:
  - Negative: an uncalibrated weeder pass incurs the published depth-gauge
    debit (reduced efficacy or extra wear) with a notice naming
    `calibrate_equipment`.
  - Positive: after `calibrate_equipment {kind:'cultivator_depth'}`, the debit
    clears, the stamp is persisted, and the pass settles normally.

### F-13-05 - Medium - Zone-scoped weed/stone orders bypass whole-field settlement

- **File/symbol**: `src/farmbench/engine/scheduler/zone-commit.ts#applyProportionalFieldEffect`
  cases `weed` (flat `0.5 ** fraction`) and `stone_pick` (final zone only,
  `stoneLoad - 1`); `src/farmbench/engine/scheduler/index.ts` completion guard
  (`progressed.order.zones !== undefined && isZoneCommittableOp(...)` skips
  `applyFieldOperationCompletion`).
- **Caller chain**: `start_work_order {operation:'weed', zoneId:'Z-01'}` ->
  order carries `zones` -> scheduler advances -> each zone commit applies the
  flat effect -> whole-field completion hook is skipped.
- **Persisted before/after**: zone-scoped weed on a 0.4 seedbank field applies
  `0.4 * 0.5^(zoneAcres/orderAcres)` per zone and writes **no**
  `weedResistance` stamp, **no** `sprayDamage` injury and **no**
  `WEED_RESISTANCE_STAMPED`/`WEED_PASS_INJURY` notice. Zone-scoped stone writes
  **no** saturated/frozen compaction and **no** 0.97 stand trample; only the
  final zone removes one class.
- **Ledger/NAV effect**: the Night weed charge still posts, so the agent pays
  the ladder price for a settlement that omits the priced injury/resistance
  consequences; the stone pass skips the compaction NAV write-down.
- **Evidence class**: source-verified.
- **Exact fix**: in the `weed` and `stone_pick` cases call the same outcome
  helpers the whole-field branch uses (tool decision, timing injury, resistance
  stamp, stone compaction/trample), scaled by `effectiveFraction`, applying the
  integral stone class once at the final zone; or refuse `zoneId`/`zones` for
  these operations with a `MIXED_FIELD_USE_ZONE_TOOL`-style redirect.
- **Regressions**:
  - Negative: a zone-scoped weeder pass at medium stage must persist the same
    efficacy-derived seedbank and the same resistance stamp as the whole-field
    pass; a zone-scoped stone pick on saturated soil must add compaction.
  - Positive: a whole-field pass is unchanged; re-committing the same zone is
    still a strict no-op.

### F-13-06 - Medium - Implement fouling is computed but never consumed; clean_implement refuses weeder/stone picker

- **File/symbol**: `src/farmbench/tools/registry/machinery-logistics.ts#implementFoulingPct`,
  `#foulingFuelUpliftPct`, `#foulingWearUpliftPct`, `#CLEANABLE_KINDS` and
  `#cleanImplementToolEntry`; no consumer in `scheduler/index.ts#postWorkOrderCosts`
  or `machinery-system.ts#createMachinerySystem`.
- **Caller chain**: `clean_implement {machineId}` on a weeder/stone picker ->
  `CLEANABLE_KINDS` (tillage/planter only) -> `CLEANING_NOT_APPLICABLE`. The
  fouling helpers have no caller outside their own module (grep-verified).
- **Persisted before/after**: `lastCleanoutDay`/`lastCleanoutYearIndex` are
  never stamped for these kinds; `implementFoulingPct` would return 0.6 for an
  uncleaned implement but no settlement reads it; `get_machinery_status` does
  not publish it.
- **Ledger/NAV effect**: none - the 2,500c cleanout can never post for these
  implements and no fuel/wear uplift is charged. The tool description's claim
  that "wear/fuel/emergence settlement reads a clean implement" is false in
  current source.
- **Evidence class**: source-verified.
- **Exact fix**: consume `foulingFuelUpliftPct`/`foulingWearUpliftPct` in
  `postWorkOrderCosts` (and the machinery wear pass) for implements; add
  `weeder`/`stone_picker` to the cleanable set or add a dedicated implement
  cleanout; publish `foulingPct` in `get_machinery_status`.
- **Regressions**:
  - Negative: before the fix, a 40-day-uncleaned weeder settles identically to
    a freshly cleaned one (documents the gap); after the fix it pays the
    published fuel/wear uplift.
  - Positive: `clean_implement` posts 2,500c once, stamps the day, clears the
    uplift, and a second call the same day does not post again.

### F-13-07 - Medium - Machine spill recovery is unreachable from any public tool

- **File/symbol**: `src/farmbench/engine/machinery.ts#recordMachineSpill`,
  `#containMachineSpill`, `#cleanMachineSpill`; `src/farmbench/engine/machinery-system.ts#settleMachineSpills`.
- **Caller chain**: none. `recordMachineSpill` is defined and exported but has
  no caller in `src/farmbench` (grep-verified across engine, tools, runner and
  public). `settleMachineSpills` runs at Night but only sees a `machine.spill`
  that some external caller (test/restored state) seeded.
- **Persisted before/after**: no public action can write `machine.spill`, so
  the `MACHINE_SPILL` notice, the uncontained violation notice and the
  once-keyed `spill-cleanup:<machineId>:<onsetTick>` posting never occur in a
  normal run.
- **Ledger/NAV effect**: the documented 2,800c containment and
  3,600c + 15c/L cleanup cannot post.
- **Evidence class**: source-verified.
- **Exact fix**: wire one producer and one recovery surface. For example, in
  the machinery breakdown/implement-break branch call
  `recordMachineSpill(machine, 'implement_break', boundedLitres, clock.ticks)`;
  expose `contain`/`clean` through an existing machinery action (or settle
  containment automatically with the quote). Keep the existing once key.
- **Regressions**:
  - Negative: before the fix, no public call sequence produces a
    `MACHINE_SPILL` notice (documents the gap).
  - Positive: after a recorded break, the notice appears; `contain` posts
    2,800c; the Night cleanup posts 3,600 + 15c/L exactly once; a replay does
    not post again and the cleaned history stays on the machine.

### F-13-08 - Medium - Mechanical weed passes pay no wet/frozen soil compaction

- **File/symbol**: `src/farmbench/engine/crop-operations.ts` weed branch
  (lines around 1672-1831) versus the stone branch (2052-2072), mulch branch and
  `#compactionAfterPass`; `src/farmbench/engine/machinery-system.ts` frozen
  pause.
- **Caller chain**: a weed order worked on saturated or frozen ground advances
  normally (or is paused at Night when frozen); the weed completion never
  writes `field.compaction`.
- **Persisted before/after**: `field.compaction` is unchanged after a weed pass
  on saturation 0.9 or frozen soil; only machine `condition`/fuel rise through
  `weatherWearMultiplier`/`terrainFuelUplift`.
- **Ledger/NAV effect**: no compaction write-down in the NAV soil bucket and no
  yield drag from that pass, unlike `stone_pick`, `mulch` and `till`.
- **Evidence class**: source-verified.
- **Exact fix**: in the weed branch compute the same saturated/frozen delta (or
  `compactionAfterPass`) the stone branch uses, persist it, and emit a notice
  naming `manage_work_windows`; alternatively refuse the pass when
  non-trafficable without a `trafficOverride`.
- **Regressions**:
  - Negative: a weed pass at saturation > 0.85 writes compaction +0.05 and a
    notice.
  - Positive: a dry-window pass leaves compaction unchanged.

## Low

### F-13-03 - Low - Stone removal is one class per pass regardless of load, condition or width

- **File/symbol**: `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`
  stone branch; `src/farmbench/engine/scheduler/zone-commit.ts` stone case.
- **Caller chain**: any completed stone-pick order.
- **Persisted before/after**: `stoneLoad` always falls by exactly 1 (whole-field
  or final zone), whether the picker is at condition 10 or 100, 2.4 m or a
  bypassed bare tractor.
- **Ledger/NAV effect**: three passes clear a load-3 field at three times the
  fuel/wear/stand-trample cost of one; condition does not change the work.
- **Evidence class**: source-verified (prior finding still open).
- **Exact fix**: scale removed classes or effective acres by
  `machineWorkRateFactor(condition)` and the bound implement width, or document
  the flat integral rule in the tool description and gate it on a real picker.
- **Regressions**:
  - Negative: a picker at condition 10 removes less (or is refused) than a
    picker at condition 100 on the same load.
  - Positive: a fresh picker on load 1 removes exactly one class and clears it.

### F-13-09 - Low - `weed` is absent from `SPECIALTY_FOR_OPERATION`

- **File/symbol**: `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION`
  (has `stone_pick: 'machine_operator'` but no `weed` entry).
- **Caller chain**: `activate_work_order`/dispatch -> `operatorQualifiedForOperation`
  -> `requiredSpecialty` undefined for weed -> no `machine_operator` specialty
  gate, no PPE machine-work gate (`machineOperation` is false).
- **Persisted before/after**: a hired hand without the machine-operator
  specialty can bind a weed pass at the 0.5 field-work skill floor; the PPE
  hazard gate is skipped for weed.
- **Ledger/NAV effect**: none directly; it widens who may work and narrows the
  injury-cost gate.
- **Evidence class**: source-verified.
- **Exact fix**: add `weed: 'machine_operator'` (and confirm the intended
  specialty for mechanical weeding), keeping `toolIsHoe` gates unchanged.
- **Regressions**:
  - Negative: a hired hand lacking `machine_operator` is refused
    `SPECIALTY_REQUIRED` on a weed order.
  - Positive: an owner or qualified hand can still bind it; existing hoe gates
    still fire.

### F-13-10 - Low - Persisted `weedResistance` stamp is outside the invariant sweep

- **File/symbol**: `src/farmbench/engine/state/invariants.ts#assertFieldChemicalState`
  (checks `weedSeedbank`, `herbicideCarryover` and work-order-derived
  `fieldMoaResistance`, not `field.weedResistance`).
- **Caller chain**: `assertStateInvariants` on Night close and snapshot reads.
- **Persisted before/after**: a tampered or corrupted `weedResistance.factor`
  outside 0..1, a bad streak/day, or a machine id not in the fleet passes the
  hub; the next weed pass clamps efficacy but trusts the stamp.
- **Ledger/NAV effect**: none directly; a corrupt stamp could silently disable
  the resistance debit (`efficacyShare = 1 - factor*0.5` clamps inside
  `mechanicalSeedbankAfter`).
- **Evidence class**: source-verified.
- **Exact fix**: extend `assertFieldChemicalState` to bound
  `weedResistance.factor` to 0..1, `sameModeStreak` to a non-negative safe
  integer, `yearIndex/day` to a valid date, `mode` to the closed union, and
  `machineId` (when present) to a live machine.
- **Regressions**:
  - Negative: a stamp with factor 1.5 or streak -1 is rejected at the tick
    boundary.
  - Positive: a valid stamp round-trips through snapshot/replay unchanged.

### F-13-11 - Low - Blocking-weed species differential is unwired in live state

- **File/symbol**: `src/farmbench/engine/application-constraints.ts#weedSeedBaseReturn`,
  `#weedSeedReturnShare`, `#weedSeedBankEntryAfterControl`; live consumer
  `soil.ts#advanceWeedSeedbank` has no species argument.
- **Caller chain**: none outside the module (grep-verified); the Night growth
  uses a flat escape increment.
- **Persisted before/after**: a thistle/waterhemp escape banks the same
  increment as a cosmetic weed; the documented ~3x blocking-species return
  never reaches state.
- **Ledger/NAV effect**: multi-season weed pressure is under-priced for
  blocking species.
- **Evidence class**: source-verified.
- **Exact fix**: give the field (or scouting record) a persisted dominant
  species and route the Night escape increment through
  `weedSeedBankEntryAfterControl`, or remove the unused helper family and its
  documentation claim.
- **Regressions**:
  - Negative: with a blocking species, the Night escape increment must exceed
    the cosmetic case by the published share.
  - Positive: a cosmetic species keeps the current trajectory bit-identical.

### F-13-12 - Low - No proactive stone-load alert outside potato/pumpkin

- **File/symbol**: `src/farmbench/engine/observe-alerts.ts#weedManagementAlerts`
  (no stone alert); the only stone alert is `crop:handling_risk` for
  potato/pumpkin in the crop alert path; stone detail otherwise lives in
  `observe-views.ts` field status rows.
- **Caller chain**: `buildObservation` -> alerts.
- **Persisted before/after**: a corn field at `stoneLoad 3` (damage probability
  0.3, NAV write-down) produces no alert; the agent must open
  `get_field_status`.
- **Ledger/NAV effect**: none directly; the consequence is a discovery delay.
- **Evidence class**: source-verified.
- **Exact fix**: add a bounded `stone:<field>:load` alert when
  `stoneLoad > stoneCeilingByCrop(cropId)`, carrying `stoneLoad`, ceiling,
  bruise risk and enabling tool `start_work_order`.
- **Regressions**:
  - Negative: a load above ceiling on corn raises the alert once per field/day.
  - Positive: a load at or below ceiling raises nothing.
