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
