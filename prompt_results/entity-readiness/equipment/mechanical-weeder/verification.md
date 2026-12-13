# Verification: Mechanical weeder (`mechanical_weeder`)

## Run identity

| Item | Value |
|---|---|
| Entity | `mechanical_weeder` |
| Seed | `farmer-bench-audit-mechanical-weeder` (declared, not executed) |
| Ruleset | `standard` |
| Opening scenario | `default` |
| Horizon | 365 days |
| Replay executed | **No** |

## What was verified

- Read `lat.md/machinery-labor.md`, `scheduler.md`, `crops.md`,
  `crop-operations.md`, `land-water.md`, `weather.md`, `finance.md`,
  `tool-plumbing.md`, `tools.md`.
- Read source for the weed trace: `catalog/equipment.ts`,
  `catalog/data/equipment.json`, `engine/machinery.ts`,
  `engine/machinery-system.ts`, `engine/equipment-acquisition.ts`,
  `engine/application-constraints.ts`, `engine/crop-operations.ts`,
  `engine/agronomy.ts`, `engine/yield.ts`, `engine/scheduler/machine-capability.ts`,
  `engine/scheduler/index.ts`, `engine/scheduler/work-orders.ts`,
  `tools/registry-work-orders.ts`, `tools/registry-work-order-activation.ts`,
  `tools/registry/machinery.ts`, `tools/registry/machinery-repair.ts`,
  `tools/registry/machinery-configure.ts`,
  `tools/registry/machinery-logistics.ts`, `engine/observe-views.ts`,
  `engine/scoring.ts`, `engine/transaction-friction.ts`.
- Checked live callers of `weedToolForOrder`, `weedToolDecision`,
  `weedPassTimingOutcome`, `mechanicalSeedbankAfter`, `fieldMoaResistance`,
  `weedResistanceForOrder`, plus the shared machinery helpers in stage 7-11.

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
