# Verification: Lime-capable spreader (`lime_capable_spreader`)

## Run identity

| Item | Value |
|---|---|
| Entity | `lime_capable_spreader` |
| Seed | `farmer-bench-audit-lime-spreader` (declared, not executed) |
| Ruleset | `standard` |
| Opening scenario | `default` |
| Horizon | 365 days |
| Replay executed | **No** |

## What was verified

- Read `lat.md/machinery-labor.md`, `scheduler.md`, `land-water.md`, `crops.md`,
  `crop-operations.md`, `weather.md`, `finance.md`, `tool-plumbing.md`,
  `tools.md`.
- Read source for the lime trace: `catalog/equipment.ts`,
  `catalog/data/equipment.json`, `engine/machinery.ts`,
  `engine/machinery-system.ts`, `engine/equipment-acquisition.ts`,
  `engine/calibration.ts`, `engine/soil.ts`, `engine/soil-grading.ts`,
  `engine/crop-operations.ts`, `engine/crop-completion-harvest.ts`,
  `engine/scheduler/machine-capability.ts`, `engine/scheduler/index.ts`,
  `engine/scheduler/work-orders.ts`, `engine/physics.ts`,
  `tools/registry-work-order-lime.ts`, `tools/registry-work-orders.ts`,
  `tools/registry-work-order-activation.ts`, `tools/registry/machinery.ts`,
  `tools/registry/machinery-configure.ts`,
  `tools/registry/machinery-repair.ts`, `tools/registry/machinery-logistics.ts`,
  `engine/transaction-friction.ts`, `engine/fuel-pricing.ts`.
- Checked live callers of `buyMachine`, `leaseMachineCostCents`,
  `checkMachineConfigure`, `applyMachineWear`, `weatherWearMultiplier`,
  `breakdownHazard`, `machineWorkRateFactor`, `machineGrounded`,
  `machineFuelBurnL`, `machineHoursUntilService`, `repairQuoteCents`,
  `repairDowntimeDays`, `resaleValueAtCondition`, `auctionRealisedGrossCents`,
  `coldStartFailureRisk`, `machineColdExposureLossPct`, `applyMachineLayUp`,
  `runScheduledMaintenance`, `applyCalibrationConsequences`,
  `applyLimeWorkOrder`, `applyLime`, `phQualityFactor`, `limeStaleStatus`,
  `LIME_HOPPER_CAPACITY_KG`, `LIME_PH_CEILING`.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | yes — every claim in stages 1-12 |
| committed-artifact | no new artifact relied on |
| runtime-probed | **none** |
| historical | prompt remediation notes, re-checked against source |

## Not verified (environment/harness limits)

- No fixed-seed 365-day run: stage 13 profitability and repeatability are
  **not verifiable**.
- No dispatcher probe: no runtime-success claim is made.
- No full test suite or check chain, per batch rules.

## Environment notes

No I/O errors (EIO) were encountered on the paths read for this audit.
