# Verification: Stone picker (`stone_picker`)

## Run identity

| Item | Value |
|---|---|
| Entity | `stone_picker` |
| Seed | `farmer-bench-audit-stone-picker` (declared, not executed) |
| Ruleset | `standard` |
| Opening scenario | `default` |
| Horizon | 365 days |
| Replay executed | **No** |

No run was executed. The identity is recorded so a later fixed-seed run can be
compared against this audit, not to claim results.

## What was verified

- Read the design docs: `lat.md/machinery-labor.md`, `scheduler.md`,
  `land-water.md`, `crops.md`, `crop-operations.md`, `weather.md`, `finance.md`,
  `tool-plumbing.md`, `tools.md`, and the root README/CHANGELOG context.
- Read source end to end for the stone-pick trace: `catalog/equipment.ts`,
  `catalog/data/equipment.json`, `engine/machinery.ts`,
  `engine/machinery-system.ts`, `engine/equipment-acquisition.ts`,
  `engine/scheduler/machine-capability.ts`, `engine/scheduler/index.ts`,
  `engine/scheduler/work-orders.ts`, `engine/scheduler/zone-commit.ts`,
  `engine/crop-operations.ts`, `engine/crop-completion-harvest.ts`,
  `engine/crop-quality.ts`, `engine/soil-grading.ts`, `engine/scoring.ts`,
  `engine/observe-views.ts`, `engine/observe-alerts.ts`,
  `tools/registry/machinery.ts`, `tools/registry/machinery-repair.ts`,
  `tools/registry/machinery-configure.ts`, `tools/registry-work-orders.ts`,
  `tools/registry-work-order-lime.ts`, `engine/calibration.ts`,
  `engine/transaction-friction.ts`, `engine/fuel-pricing.ts`.
- Checked every named helper for a live caller: `weatherWearMultiplier`,
  `machineWorkRateFactor`, `machineGrounded`, `breakdownHazard`,
  `machineBreakdownProbability`, `machineFuelBurnL`, `fuelBurnAgainstReserve`,
  `machineHoursUntilService`, `repairQuoteCents`, `repairDowntimeDays`,
  `resaleValueAtCondition`, `auctionRealisedGrossCents`, `auctionSettlement`,
  `coldStartFailureRisk`, `machineColdExposureLossPct`, `applyMachineLayUp`,
  `runScheduledMaintenance`, `applyCalibrationConsequences`,
  `applyFieldOperationCompletion`, `potatoBlightQuality`.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | yes — every claim in stages 1-12 |
| committed-artifact | no new artifact relied on |
| runtime-probed | **none** |
| historical | only the prompt's own remediation notes, which were re-checked against source |

## Not verified (environment/harness limits)

- No fixed-seed 365-day run, so stage 13 profitability and repeatability are
  **not verifiable**.
- No dispatcher probe, so no claim is made that a tool call succeeds at
  runtime; source reachability is the strongest claim made.
- No full test suite or check chain was run, per the batch rules.

## Environment notes

No I/O errors (EIO) were encountered on the paths read for this audit.
