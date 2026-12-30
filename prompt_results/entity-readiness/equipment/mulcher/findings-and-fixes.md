# Findings and fixes

Re-derived from current source on 2026-12-29 for
`prompts/plan-prompt/equipment-22-mulcher.md`. Evidence class: `source-verified` only.
No source, test, catalog, config or `lat.md/` file was modified.

## Ranked findings

### MULCHER-H-01 — High: a bare tractor can run both mulcher operations

- **Where:** `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`
  (`mountedOperation` at lines 613–631; `fleetCaps` at 376–392).
- **What:** `mountedOperation` only includes `till | roll | weed | stone_pick`. `mulch` and
  `terminate_cover` are not required to bind an implement, and `fleetCaps` is built from the
  whole catalog (so it always contains `mulch`/`terminate_cover` once the catalog has the
  `mulcher` row). A `utility_tractor_75` with no attachment passes every gate and receives
  the order; `get_action_capacity` reads the same `ok` verdict, so nothing flags the missing
  implement. **Impact:** the 1,200,000 c mulcher / 324,000 c lease is
  never required to perform its own work — the asset is economically bypassed. This is the
  single reason a rational agent does not need to acquire the entity.
- **Fix:** add `'mulch'` and `'terminate_cover'` to the `mountedOperation` predicate in
  `machineCapabilityVerdict`, and scope `fleetCaps` to the farm's owned, delivered,
  serviceable fleet when one exists (keep the catalog fallback for catalog-less callers).
  The existing refusal `IMPLEMENT_INCOMPATIBLE` plus `enablingTool: 'configure_machine'`
  already covers the follow-up.
- **Positive regression:** `activate_work_order` for a `mulch` order with a bare orchard
  tractor and no `attachmentId` must return `IMPLEMENT_INCOMPATIBLE` naming
  `configure_machine`; the order must be unchanged and no fuel or wear posted.
- **Negative regression:** the same call with `attachmentId` set to an owned serviceable
  `mulcher` and `machineId` set to an owned 75 hp tractor must return `OK` and activate;
  a 60 hp tractor must be refused `IMPLEMENT_INCOMPATIBLE`.

### MULCHER-M-01 — Medium: the mulcher calibration debit has no settlement consumer

- **Where:** `src/farmbench/engine/calibration.ts#mulcherCalibrationLossPct` (152–155) and
  `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` (1288–1548).
- **What:** the mulcher calibration kind and 365-day interval are real and `calibrate_equipment`
  stamps them, but `applyCalibrationConsequences` has no `order.operation === 'mulch'`
  branch, and its early guard skips a mulch order whose `calibrationDays` is absent (which is
  the purchase state). `mulcherCalibrationLossPct` has one occurrence in `src/` (its own
  declaration). The calibrate tool description advertises a residue-incorporation debit that
  is never applied, and `get_machinery_status` reports the stamp as overdue with no effect.
- **Fix:** add to `applyCalibrationConsequences` a branch keyed on
  `order.operation === 'mulch' && calibrationOverdue('mulcher', machine.calibrationDays?.mulcher, now)`
  that reduces `field.residueKgHa` by `mulcherCalibrationLossPct(true)` and emits the same
  add-once `MULCHER_UNCALIBRATED` notice used for the other kinds. Also include `mulch` in
  the early-guard condition so a never-calibrated mulcher is treated as overdue rather than
  skipped.
- **Positive regression:** with a mulcher whose `calibrationDays.mulcher` is 366 days old,
  a completed `mulch` order loses up to 5% of residue and emits the notice; the same order
  with a fresh stamp loses none.
- **Negative regression:** a `mulch` order with no calibration stamp at all must still
  settle to the same residue as today unless the run opts into the new gate; no other
  operation's calibration handling may change.

### MULCHER-M-02 — Medium: `mulch` and `terminate_cover` are not discoverable from the tool schema

- **Where:** `src/farmbench/tools/registry/scheduler.ts#start_work_order` (description and
  schema at 347–370); `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema`
  (`operation` resolves to `{ not: { type: 'null' } }`); `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`.
- **What:** the only way to create a mulch order is a free-form `operation` string; no tool
  name or description mentions `mulch`, and the schema publishes no enum of admissible
  operations. `terminate_crop` exists by name but the description names only a failed stand
  or cover mix and the termination result is a work order for `terminate_cover`. A
  schema-driven provider has no way to discover the vocabulary.
- **Fix:** in `start_work_order`, add a hand-written `operation` property with
  `enum: WORK_ORDER_OPERATIONS` and a description that names the field operations; or add a
  `mulch_field` wrapper next to the other field-work tools.
- **Positive regression:** `exportToolSchemas()` for `start_work_order` contains an
  `operation.enum` that includes `mulch` and `terminate_cover`; an invalid operation is
  rejected by schema validation instead of the handler.
- **Negative regression:** the existing `start_work_order` calls used by the scripted driver
  still validate and create the same orders.

### MULCHER-L-01 — Low: `terminate_cover` lacks the `machine_operator` specialty

- **Where:** `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION` (249–270).
- **What:** `mulch` maps to `machine_operator`; `terminate_cover` is absent, so an
  unspecialized hand needs only the field-work skill floor to bind a mulcher termination
  order, unlike mulching.
- **Fix:** add `terminate_cover: 'machine_operator'` to `SPECIALTY_FOR_OPERATION`.
- **Positive regression:** an unspecialized hired hand is refused `SPECIALTY_REQUIRED` for
  `terminate_cover`; a `machine_operator` hand is accepted.
- **Negative regression:** owner-operated termination is still accepted (owner is exempt
  from the specialty map) and existing termination tests still pass.

### MULCHER-L-02 — Low: `FUEL_REQUIRED` refusal for an implement-bound order is a dead end

- **Where:** `src/farmbench/engine/scheduler/machine-capability.ts` lines 326–340.
- **What:** the fuel gate fires on `machine.fuelTankL === undefined` for
  `mulch`/`terminate_cover` and returns `enablingTool: 'refuel'`. When the caller binds the
  mulcher row itself as `machineId` (a plausible pick, because the mulcher is a machine
  record), the mulcher has no fuel tank (`fuel_capacity_l: null`), so `refuel` can never
  clear the refusal.
- **Fix:** resolve the working power unit before the fuel gate; if the bound machine is a
  tankless implement, return `IMPLEMENT_REQUIRES_TRACTOR` with
  `enablingTool: 'configure_machine'` (or auto-resolve to the configured tractor).
- **Positive regression:** binding a mulcher alone returns a recoverable code whose
  enabling tool is `configure_machine` and the order remains proposed.
- **Negative regression:** binding the tractor + mulcher still passes the fuel gate.

### MULCHER-L-03 — Low: calibration copy overstates a consequence (same root as MULCHER-M-01)

- **Where:** `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`
  description (line 127).
- **What:** "Baler and mulcher routines clear their bounded bale-quality and
  residue-incorporation debits" — the baler debit is live, the mulcher one is not.
- **Fix:** resolved by MULCHER-M-01; no separate change needed.

## Prior findings not reproducible

- The previous report listed `applyMachineLayUp`, `runScheduledMaintenance`,
  `applyCalibrationConsequences`, `applyMachineOdometer` and `lay_up_machine` as "present
  but not exported" Medium findings. They are internal helpers of `createMachinerySystem`
  (or a tool definition field) and are invoked on the live Night pass — non-export is not a
  defect. They are not re-reported.
- `COMMON-06` (recommendationId in `buy_machine`), `COMMON-08` (lay-up silent no-op), the
  invariants-at-dispatcher claim, `F-EQ-02` (odometer) and
  `MULCHER-CALIBRATION-KIND` / `TERMINATE-COVER-LOOP` / `MULCH-BONUS` are confirmed resolved
  in current source (see stages 01–13) and are not re-reported.

## Positive / negative regression requirements (summary)

Every fix above must land with a paired scenario: the positive case proves the guard fires
or the consequence applies; the negative case proves the happy path and the owner-operated
path still work and no state is mutated on refusal. No test was added or run in this audit.
