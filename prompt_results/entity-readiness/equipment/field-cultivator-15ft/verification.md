# Verification — Field cultivator (15 ft)

## Method

Direct reads and greps of the current source tree. The `lat` CLI is not installed; semantic search was not used. No `bun test`, no full check chain, no model provider, no dispatcher probe.

## Sources read

`catalog/data/equipment.json`, `catalog/equipment.ts`, `engine/machinery.ts`, `engine/machinery-system.ts`, `engine/crop-operations.ts`, `engine/crop-interventions.ts`, `engine/tillage-policy.ts`, `engine/calibration.ts`, `engine/equipment-acquisition.ts`, `engine/fuel-pricing.ts`, `engine/scheduler/index.ts`, `engine/scheduler/machine-capability.ts`, `engine/scoring.ts`, `engine/tick.ts`, `engine/ledger.ts`, `engine/state/invariants.ts`, `engine/state/invariants-extra.ts`, `tools/registry/machinery.ts`, `machinery-repair.ts`, `machinery-auction.ts`, `machinery-logistics.ts`, `tools/registry-work-orders.ts`, `tools/registry-work-order-activation.ts`, `tools/registry/scheduler.ts`.

## Evidence classes used

source-verified only; no committed-artifact, runtime-probed or historical claims were used to establish status.

## Claims not verified

- Runtime dispatcher/scheduler behaviour.
- Economic viability over a fixed-seed year.
- Reachability of the duplicate-buy exploit in a real opening state.

## Runtime probes not performed

None authorised; seed/ruleset/scenario/horizon recorded in the README for reproducibility only.

## Prior-audit items checked

| Item | Status in current source |
|---|---|
| COMMON-01 | **Open** for starting-fleet ids (FC-01) |
| CAP-OBS | **Appears resolved**: width/speed/acres projected in `get_machinery_status` (`tools/registry/machinery.ts:681-684`) |
| Depth/weed-flush seam | Resolved: `tillPassQuality`/`tillWeedMultiplier` drive seedbed and seedbank |
| COMMON-08 lay-up no-op | Resolved: explicit codes and one 8,500¢ line |
| F-EQ-02 odometer | Resolved: unconditional Night pass |

## Enhancement pass

Re-verified from current source (all **source-verified** unless noted):

- Catalog row `field_cultivator_15ft` (`src/farmbench/catalog/data/equipment.json:330-356`): tillage T1, tractor mount, 150 hp, 4.6 m, `["till"]`, lead 0, 1,200,000 / 630,000 / 27,000 c - **committed-artifact**. Starting fleet (`:1056-1061`): condition 60, 600,000 c resale.
- FC-01: `duplicateEquipmentAcquisition` (`src/farmbench/tools/registry/machinery.ts:602-614`) bypasses starting-fleet ids; callers `:952` (`buy_machine`) and `:1731` (`lease_machine`).
- FC-02: cold-exposure skip at `src/farmbench/engine/machinery-system.ts:2557-2562` requires both no tank and not `winterExposureEligible`; `winterExposureEligible: true` is stamped at `src/farmbench/engine/scenario.ts:600` and `src/farmbench/tools/registry/machinery.ts:1158`; the exposure charge is `machinery-system.ts:2570-2593`; Night cold risk `:377-383`.
- FC-03: `TILLAGE_SYSTEM_CONFLICT` without `enablingTool` at `src/farmbench/tools/registry-work-orders.ts:531-540`; with it at `src/farmbench/tools/registry/machinery/hire-contractor.ts:298-308`; notice map `src/farmbench/engine/observe-alerts.ts:3259`.
- FC-04: `calibrationOverdue` `src/farmbench/engine/calibration.ts:304-332`; seedbed factor `src/farmbench/engine/crop-operations.ts:1745-1758`; fuel uplift `src/farmbench/engine/machinery-system.ts:1010`; existing notice `CULTIVATOR_DEPTH_UNCALIBRATED` at `:1307-1317`.

Not re-verifiable in this pass:

- Runtime dispatcher/scheduler behaviour and economic viability: no run executed; runtime not re-probed.
- Reachability of FC-01 in a real opening state: depends on the opening fleet and the buy tool path, source-traced only.

Queries used: grep `duplicateEquipmentAcquisition`, `cultivator_depth`, `TILLAGE_SYSTEM_CONFLICT`, `COLD_WEAR_MULTIPLIER`, `winterExposureEligible`; reads of the catalog row and starting fleet, `machinery.ts` (duplicate guard, buy/lease), `machinery-system.ts` (cold exposure, calibration notices), `crop-operations.ts`, `calibration.ts`, `registry-work-orders.ts`, `hire-contractor.ts` and `observe-alerts.ts`.

Evidence-class summary: ~15 claims source-verified, catalog values committed-artifact, 0 runtime-probed, 0 historical. Four findings: 1 confirmed, 3 corrected, 0 invalidated, 0 new.
