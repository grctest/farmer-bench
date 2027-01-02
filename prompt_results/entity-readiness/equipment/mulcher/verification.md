# Verification

## Method

- Source re-derived on 2026-12-29 from `src/` and `lat.md/` in this checkout.
- Every material claim in this report is labelled `source-verified`; no claim is labelled
  `runtime-probed` because no fixed-seed dispatcher probe or model session was run.
- `lat.md/` files read for the audit: `machinery-labor.md`, `scheduler.md`, `crops.md`,
  `crop-operations.md`, `nutrient-herd-detail.md`, `land-water.md`, `weather.md`,
  `finance.md`, `events-markets.md`, `tool-catalog.md`, `tool-domains.md`,
  `tool-plumbing.md`, `tools.md` plus root `README.md` and `CHANGELOG.md`.
- No `plans/`, `deferred/`, `agent-readiness*/`, `code-quality*/`, sales or environmental
  audit was used to establish current status.
- No `bun test`, full check chain, or live model provider was run.
- No file under `src/`, `tests/`, catalogs, config or `lat.md/` was modified.

## Anchor resolution

All named symbols from the prompt resolve in the current tree:

| File | Symbol | Found |
|---|---|---|
| `src/farmbench/catalog/equipment.ts` | `parseEquipmentCatalog`, `EQUIPMENT_OPERATIONS` | yes |
| `src/farmbench/tools/registry/machinery.ts` | `machineryToolEntries` | yes |
| `src/farmbench/engine/equipment-acquisition.ts` | `buyMachine`, `leaseMachineCostCents` | yes |
| `src/farmbench/engine/machinery.ts` | `checkMachineConfigure`, `applyMachineWear`, `weatherWearMultiplier`, `breakdownHazard`, `machineWorkRateFactor`, `machineGrounded`, `machineFuelBurnL`, `machineHoursUntilService`, `repairDowntimeDays`, `repairQuoteCents`, `resaleValueAtCondition`, `auctionRealisedGrossCents`, `coldStartFailureRisk`, `machineColdExposureLossPct`, `COLD_START_UPSET_PCT`, `COLD_WEAR_MULTIPLIER` | yes |
| `src/farmbench/engine/machinery-system.ts` | `createMachinerySystem`, `runScheduledMaintenance`, `applyMachineLayUp`, `applyCalibrationConsequences` | yes (internal functions, called from `createMachinerySystem`) |
| `src/farmbench/tools/registry/machinery-repair.ts` | `repairToolEntries` | yes |
| `src/farmbench/tools/registry/machinery-logistics.ts` | `lay_up_machine` (tool name), `calibrationKindsForMachine` | yes |
| `src/farmbench/tools/registry/machinery-configure.ts` | `configureMachineToolEntry` | yes |
| `src/farmbench/engine/calibration.ts` | `CALIBRATION_KINDS`, `CALIBRATION_INTERVAL_DAYS`, `mulcherCalibrationLossPct` | yes |
| `src/farmbench/engine/intercropping.ts` | `terminateIntercrop` | yes |
| `src/farmbench/engine/crop-operations.ts` | `applyFieldOperationCompletion` | yes |
| `src/farmbench/engine/crop-completion.ts` | `applyCropWorkOrderCompletion` | yes |
| `src/farmbench/tools/registry.ts` | `exportToolSchemas`, `availableToolsForState`, `providerVisibleTools` | yes |
| `src/farmbench/engine/observe.ts` | `buildObservation` | yes |
| `src/farmbench/engine/tick.ts` | `runTick` | yes |
| `src/farmbench/engine/ledger.ts` | `postLedgerEntry` | yes |
| `src/farmbench/engine/scoring.ts` | `scoreFarmRun` | yes |
| `src/farmbench/engine/state/invariants.ts` | `assertStateInvariants` | yes |

Zero-caller symbols found in this audit:

- `src/farmbench/engine/calibration.ts#mulcherCalibrationLossPct` — no caller outside its
  own declaration (MULCHER-M-01).
- `MULCHER_MAX_RESIDUE_LOSS_PCT` — only read by `mulcherCalibrationLossPct`.

All other named helpers have at least one live caller (`applyMachineWear` ←
`machinery-system.ts`; `checkMachineConfigure` ← `machinery-configure.ts` and
`registry-work-order-activation.ts`; `weatherWearMultiplier` ← `applyMachineWear` and
`observe-views.ts`; `breakdownHazard` ← `machinery-system.ts`; `machineWorkRateFactor` ←
`scheduler/index.ts`; `machineFuelBurnL` ← `workOrderFuelBurnL`; `runScheduledMaintenance`,
`applyMachineLayUp`, `applyCalibrationConsequences` ← `createMachinerySystem`;
`lay_up_machine` ← `machineryToolEntries`; `terminateIntercrop` ←
`applyFieldOperationCompletion` and the `terminate_intercrop` tool;
`applyFieldOperationCompletion` and `applyCropWorkOrderCompletion` ←
`createSchedulerSystem`; `postLedgerEntry` ← many; `assertStateInvariants` ←
`runner/dispatcher.ts` and `runTick`).

## Runtime status

- **Not re-probed.** No fixed-seed dispatcher probe was executed; the prior committed
  reference artifacts were not consulted for current status.
- Items that would need a runtime probe before being called "fully functional":
  - that a fixed-seed 365-day run can buy/lease the mulcher, complete a `terminate_cover`
    and a `mulch` order, and settle without any invariant failure;
  - that a second season preserves condition, hours, service and intercrop history;
  - the effective economic return in the default opening scenario.
- The source-only findings above (MULCHER-H-01, MULCHER-M-01, MULCHER-M-02) are established
  without a runtime run because they are direct gate/caller facts in current code.

## Limitations

- A source audit cannot prove a dispatcher path succeeds or that the fixed-seed 365-day run
  reaches terminal state.
- Profit conclusions are arithmetic illustrations only; no seed was run.
- "Prior reports" in this folder were replaced by this report; the historical files were
  not used as evidence.

## Implementation verification (2027-01-02)

Commands run (targeted only, nothing repo-wide):

| Command | Result |
|---|---|
| `bun run tmp-probe-mulch.ts` (probe: bare tractor `machineCapabilityVerdict` for `mulch` and `terminate_cover`) | pass — both return `IMPLEMENT_INCOMPATIBLE` with `enablingTool: 'configure_machine'` |
| `bun test tests/unit/entity-readiness/equipment-mulcher.test.ts` | 27 pass / 2 fail — the 2 failures are the pre-existing, unrelated MUL-009 intercrop-N assertions (see below); the other 27 include all new MULCHER-* regressions |
| `bun test tests/unit/entity-readiness/workers-machine-operator-specialty.test.ts` | 40 pass / 0 fail (covers the `SPECIALTY_FOR_OPERATION` change) |
| `bun test tests/unit/tools/schema-handler-parity.test.ts` | 6 pass / 3 fail — pre-existing failures in unrelated tool schemas (`spray_field.windMs`, `repair_tile.repairCostCents`, global key vocabulary), identical with and without this change |

Probe evidence (before the fix a bare tractor fell through to the generic
`NO_CAPABLE_EQUIPMENT` gate; after the fix):

```
bare tractor mulch verdict:
  {"ok":false,"code":"IMPLEMENT_INCOMPATIBLE","data":{"operation":"mulch",
   "machineId":"utility_tractor_75","reason":"mulch requires a mounted implement on a
   tractor with enough horsepower","enablingTool":"configure_machine"}}
bare tractor terminate_cover verdict:
  {"ok":false,"code":"IMPLEMENT_INCOMPATIBLE","data":{"operation":"terminate_cover",
   "machineId":"utility_tractor_75","reason":"terminate_cover requires a mounted
   implement on a tractor with enough horsepower","enablingTool":"configure_machine"}}
```

New regression tests (all in `tests/unit/entity-readiness/equipment-mulcher.test.ts`):

- `MULCHER-H-01 ...` — owned mulcher on the 75 hp tractor passes; 60 hp tractor refused
  `IMPLEMENT_INCOMPATIBLE`; bare tractor refused for both operations with
  `configure_machine`.
- `MULCHER-M-01 ...` — overdue `calibrationDays.mulcher` loses 5% residue and emits
  `MULCHER_UNCALIBRATED`; a fresh stamp leaves residue at 1000 and emits no notice.
- `MULCHER-M-02 ...` — `exportToolSchemas()` `start_work_order.operation.enum` contains
  `mulch` and `terminate_cover`; `validateToolArgs` refuses an unknown operation.
- `MULCHER-L-01 ...` — `requiredSpecialtyForOperation('terminate_cover')` is
  `machine_operator`.
- `MULCHER-L-02 ...` — binding the tankless mulcher alone returns `IMPLEMENT_INCOMPATIBLE`
  (`configure_machine`); a refuelled tractor + mulcher still passes the fuel gate.
- Pre-existing `MUL-001 negative` now expects `IMPLEMENT_INCOMPATIBLE` (the new, specific
  refusal) instead of the generic `NO_CAPABLE_EQUIPMENT`.

Not run (environment/parallel-worker constraints): whole-repo type check, full test
suite, `lat check`, golden regeneration. `lat.md` was not edited; the only related claim
(`lat.md/machinery-labor.md`: mulch is bound to the bound machine's own catalog
capabilities/attachment/required_power_hp) stays true.

### Pre-existing failures observed (unrelated, left untouched)

- `MUL-009 ... positive: a work-order completion banks the companion N and residue` —
  companion N credit is biomass-gated (`field.forageKgHa === 0` in the fixture), so the
  assertion `N > 95` fails at 95; present in `HEAD`.
- `MUL-009 ... negative: direct terminate_intercrop without a bound machine is refused` —
  the handler now returns `PRECONDITION_FAILED` from the age gate before the
  enabling-tool branch.
- `schema-handler-parity.test.ts` 3 failures — unrelated tool schema drift from
  concurrent workers.
