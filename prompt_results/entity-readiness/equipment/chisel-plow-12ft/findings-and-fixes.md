# Findings and fixes

Audit date: 2026-12-29. Evidence classes: source-verified, committed-artifact
(tests), historical (prior reports). No runtime probe was performed.

## Open findings

### CH12-001 — Implement calibration fuel uplift is missing from the tractor tank draw — Medium

- **File / symbol**: `src/farmbench/engine/machinery-system.ts` `regimeFuelUplift`
  call inside the machinery tick (`:409-417`); compare
  `src/farmbench/engine/scheduler/index.ts:2574` `workOrderFuelBurnL` which does
  pass the bound implement.
- **What happens**: `regimeFuelUplift` resolves `stampFor(kind)` from
  `implement?.calibrationDays?.[kind] ?? machine.calibrationDays?.[kind]`. The
  machinery tick calls it without the implement, so an overdue
  `cultivator_depth` stamp on the chisel plow (or `tyres` on an implement) adds
  no 3 % / 8 % fuel uplift to the 250 L tractor tank. Only `fuelCents` for
  tankless power units sees the uplift.
- **Fix**: resolve the working implement once in the tick loop (already done
  for wear via `workingMachineId`) and pass it to `regimeFuelUplift`, matching
  the scheduler call.
- **Positive regression**: stamp a plow `calibrationDays.cultivator_depth` 400
  days old, run a till tick, assert the tractor's tank draw is 3 % higher than
  the calibrated baseline and equals the scheduler's `workOrderFuelBurnL`
  figure.
- **Negative regression**: a freshly calibrated plow burns the baseline and
  no uplift is double-counted between the tick draw and `postWorkOrderCosts`
  (which must remain 0 fuel cash for the on-board tank).

### CH12-002 — `get_machinery_status` publishes `acresPerHour: null` for the plow — Low

- **File / symbol**: `src/farmbench/tools/registry/machinery.ts:692-694`
  (equipment catalog projection).
- **What happens**: the projection forwards `item.acres_per_hour ?? null`, which
  is null for `chisel_plow_12ft`. The engine derives 4.39 ac/h from
  `3.7 m × 6 kph ÷ 10 × 0.8` in `planOperationCapacity`.
- **Fix**: in the projection, if the row has `working_width_m` but no
  `acres_per_hour`, compute `widthM × (working_speed_kph ?? 6) ÷ 10 × 0.8` using
  the same shared authority as the capacity plan (export a helper rather than
  duplicating the constant).
- **Positive regression**: status read for `chisel_plow_12ft` returns a
  numeric `acresPerHour` equal to the `start_work_order` capacity plan's
  `areaRateAcH`.
- **Negative regression**: a header or sprayer with a published
  `acres_per_hour` still returns its catalog figure unchanged.

### CH12-003 — The chisel plow carries no implement weight in the catalog — Low

- **File / symbol**: `src/farmbench/catalog/data/equipment.json:304-330`;
  `compactionUplift` (`src/farmbench/engine/soil-grading.ts:97`).
- **What happens**: the chisel has no `implement_weight_kg`, so the plow's own
  weight never contributes to the wet-compaction uplift. Only
  `configure.implementWeightKg` (caller-supplied, minimum 0) contributes.
- **Fix**: add a published `implement_weight_kg` to the chisel row and let
  `machinePhysicsForOrder` fall back to the catalog weight (currently only
  `configure` weight is read). Also clamp/replace the caller-supplied value so
  a farmer cannot zero out a real implement's weight to avoid compaction.
- **Positive regression**: a wet till pass with the catalog-weighted chisel
  uses the published weight and produces a higher compaction uplift than a
  zero-weight implement.
- **Negative regression**: an explicit configure weight still overrides the
  catalog weight and remains bounded by `MACHINE_PHYSICS_BOUNDS`.

### CH12-004 — Engine `buyMachine` has no duplicate equipment guard — Low

- **File / symbol**: `src/farmbench/engine/equipment-acquisition.ts`
  `buyMachine`; guard exists only at `tools/registry/machinery.ts:600`
  (`duplicateEquipmentAcquisition`).
- **What happens**: the provider-visible `buy_machine` / `lease_machine` tools
  refuse a second `chisel_plow_12ft` with `DUPLICATE_EQUIPMENT` (so the
  prompt's "COMMON-01 remains open" caveat is **not** true on the tool
  surface). A direct engine caller can still append a duplicate.
- **Fix**: move `duplicateEquipmentAcquisition` into the engine/domain layer
  (or add a guard flag to `buyMachine`) and have the handlers reuse it.
- **Positive regression**: calling `buyMachine` with an already-owned
  `chisel_plow_12ft` throws/returns the domain duplicate code and does not
  append or debit.
- **Negative regression**: buying a different implement id, or buying after
  the first was sold, still succeeds.

### CH12-005 — Till completion has no per-order idempotency key — Low

- **File / symbol**: `src/farmbench/engine/crop-operations.ts`
  `applyFieldOperationCompletion` till branch (`:1878`).
- **What happens**: the scheduler only calls completion for orders that reach
  `complete`, which prevents the normal double-run. A direct replay of the
  engine function for the same order re-applies residue, compaction and the
  failed-stand clearing.
- **Fix**: stamp `lastTillageOrderId` / a completion key on the order (or into
  the field) and no-op when the same order id is seen twice.
- **Positive regression**: calling `applyFieldOperationCompletion` twice with
  the same till order leaves residue/compaction/stand identical after the
  second call.
- **Negative regression**: a second distinct till order still applies a second
  pass.

### CH12-006 — Tillage does not append a `fieldHistory` record — Low

- **File / symbol**: `engine/crop-operations.ts` till branch; compare
  `withFieldHistoryOncePerCropYear` usage at `:1544-1549`.
- **What happens**: residue, compaction and `lastTillage*` persist and are
  observable, but there is no tillage history row.
- **Fix**: append a bounded `fieldHistory` entry with `{operation: 'till',
  depthCm, passes, yearIndex, day, seedbedQuality}` once per completed order.
- **Positive regression**: after a till, `field.fieldHistory` contains one new
  record with the depth/pass settings.
- **Negative regression**: a refused/no-till till creates no history record.

### CH12-007 — Chisel working speed falls back to the generic 6 kph constant — Low

- **File / symbol**: `src/farmbench/catalog/data/equipment.json:312`
  (`working_speed_kph: null`); `PUBLISHED_WORK_SPEED_KMH = 6` in
  `tools/registry-work-orders.ts:382`.
- **What happens**: the catalog gives no implement-specific speed, so the
  capacity plan uses the generic constant.
- **Fix**: publish a `working_speed_kph` for the chisel (e.g. 8 kph) or express
  the fallback explicitly in the status projection so the farmer can see why
  the number is 6.
- **Positive regression**: `planOperationCapacity` for `chisel_plow_12ft`
  uses the catalog speed once published.
- **Negative regression**: other implements without a speed still use the 6 kph
  fallback.

## Claimed-open items verified resolved in current source

- **COMMON-06** (recommendationId absent from the closed `buy_machine` schema):
  `fallbackArgKeysFor` in `tools/input-schema-fallbacks.ts` admits it and
  normalizes the snake_case alias — resolved.
- **COMMON-08** (lay-up silent Night no-op): `lay_up_machine` is provider-visible
  with `NO_COVERED_STORAGE` / `SHED_FAILED` / `SHED_FULL` codes and posts one
  8,500¢ ledger line — resolved.
- **Invariants only at effect/tick boundaries**: `assertStateInvariants` runs on
  post-invoke state from `runner/dispatcher.ts` — resolved.
- **F-EQ-02** (odometer only in the realism ruleset): `applyMachineOdometer` runs
  in the unconditional Night pass in `machinery-system.ts` — resolved.
- **Depth calibration + failed-stand seam**: `applyFieldOperationCompletion`
  reads `calibrationOverdue('cultivator_depth')`, applies
  `CULTIVATOR_DEPTH_SEEDBED_FACTOR`, and clears a failed stand — resolved.
- **CAP-OBS** (working width / acres-per-hour absent): the projection now
  publishes `workingWidthM`, `workingSpeedKph` and `acresPerHour` — resolved by
  presence, but **CH12-002** remains for the null `acresPerHour` value.
- **Six-night cold-exposure cap**: `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`
  is exported at `engine/machinery.ts:1684` and enforced in
  `applyMachineColdExposure` at `engine/machinery-system.ts:2792` — resolved
  (the prompt caveat is stale).
- **COMMON-01** (second buy not refused): the tool handlers now refuse with
  `DUPLICATE_EQUIPMENT` (`tools/registry/machinery.ts:1006,1880`) — resolved at
  the provider surface; **CH12-004** records the remaining engine gap.
