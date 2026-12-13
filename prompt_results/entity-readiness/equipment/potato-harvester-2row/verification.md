# Verification: Potato harvester (2-row trailed) (`potato_harvester_2row`)

## Run identity

| Item | Value |
|---|---|
| Entity | `potato_harvester_2row` |
| Seed | `farmer-bench-audit-potato-harvester` (declared, not executed) |
| Ruleset | `standard` |
| Opening scenario | `default` |
| Horizon | 365 days |
| Replay executed | **No** |

## What was verified

- Read `lat.md/machinery-labor.md`, `scheduler.md`, `crops.md`,
  `crop-operations.md`, `land-water.md`, `weather.md`, `finance.md`,
  `tool-plumbing.md`, `tools.md`.
- Read source for the lift trace: `catalog/equipment.ts`,
  `catalog/data/equipment.json`, `engine/crop-completion-harvest.ts`,
  `engine/crop-quality.ts`, `engine/harvest.ts`,
  `engine/storage-logistics.ts`, `engine/contractor-capacity.ts`,
  `engine/calibration.ts`, `engine/machinery.ts`,
  `engine/machinery-system.ts`, `engine/scheduler/machine-capability.ts`,
  `engine/scheduler/index.ts`, `engine/scheduler/work-orders.ts`,
  `tools/registry-work-order-harvest.ts`, `tools/registry-work-orders.ts`,
  `tools/registry-work-order-activation.ts`, `tools/registry/storage.ts`,
  `tools/registry/machinery.ts`, `tools/registry/machinery-repair.ts`,
  `tools/registry/machinery-logistics.ts`, `engine/scoring.ts`,
  `engine/transaction-friction.ts`.
- Checked live callers of `potatoCureOutcome`, `potatoFieldCureForecast`,
  `potatoBlightQuality`, `harvestQualityOverlay`, `stoneBruiseDockagePct`,
  `stoneDamageProbability`, `rootOccupancyCwt`, `storageCapacityAvailable`,
  `BASE_POOL_CREW_DAYS`, `bookContractor`, plus the shared machinery helpers in
  stages 6-11.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | yes — every claim in stages 1-12 |
| committed-artifact | no new artifact relied on |
| runtime-probed | **none** |
| historical | prompt remediation notes, re-checked against source |

## Not verified (environment/harness limits)

- No fixed-seed 365-day run: stage 13 is **not verifiable**.
- No dispatcher probe: no runtime-success claim.
- No full test suite or check chain, per batch rules.

## Environment notes

No I/O errors (EIO) were encountered on the paths read for this audit.
