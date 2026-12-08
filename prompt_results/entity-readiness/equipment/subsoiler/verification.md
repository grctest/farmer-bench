# Verification — Subsoiler

## Method

Direct reads and greps of the current source tree. The `lat` CLI is not installed; semantic search was not used. No `bun test`, no full check chain, no model provider, no dispatcher probe.

## Sources read

`catalog/data/equipment.json`, `catalog/equipment.ts`, `engine/machinery.ts`, `engine/machinery-system.ts`, `engine/crop-operations.ts`, `engine/soil-grading.ts`, `engine/scoring.ts`, `engine/tillage-policy.ts`, `engine/calibration.ts`, `engine/equipment-acquisition.ts`, `engine/fuel-pricing.ts`, `engine/state/foundation-seams.ts`, `engine/scheduler/index.ts`, `engine/scheduler/machine-capability.ts`, `engine/tick.ts`, `engine/ledger.ts`, `engine/state/invariants.ts`, `engine/observe-views.ts`, `engine/observe-alerts.ts`, `tools/registry/machinery.ts`, `machinery-repair.ts`, `machinery-auction.ts`, `machinery-logistics.ts`, `tools/registry-work-orders.ts`, `tools/registry-work-order-activation.ts`, `tools/registry/scheduler.ts`.

## Evidence classes used

source-verified only; no committed-artifact, runtime-probed or historical claims were used to establish status.

## Claims not verified

- Runtime dispatcher/scheduler behaviour.
- Economic viability of deep ripping over a fixed-seed year.
- Whether an agent discovers the deep-argument aliases without an error loop.

## Runtime probes not performed

None authorised; seed/ruleset/scenario/horizon recorded in the README for reproducibility only.

## Prior-audit items checked

| Item | Status in current source |
|---|---|
| COMMON-01 second buy | **Not applicable**: subsoiler is not in `starting_fleet`, so `duplicateEquipmentAcquisition` refuses a second buy |
| CAP-OBS | **Appears resolved**: width/speed/acres projected in `get_machinery_status` |
| Deep-till settings/fuel seam | Resolved: `INVALID_TILL_SETTINGS`, `deepTillFuelUpliftPct`, `deep_till` reduces `deepCompaction` |
| COMMON-08 lay-up no-op | Resolved: explicit codes and one 8,500¢ line |
| F-EQ-02 odometer | Resolved: unconditional Night pass |

## Enhancement pass

Re-verified against the current tree (read/grep only, no dispatcher):

- Catalog row: `equipment.json:357-383` (tillage, T1, tractor, 150 hp, 3 m,
  5 kph, `till`, 900000/472500/20250, lead 7, null fuel).
- Deep-arg parsing and bounds: `registry-work-orders.ts:805-851`.
- Deep completion branch: `crop-completion`/`crop-operations.ts:1795-1832`;
  shallow condition terms `:1760-1788`.
- Calibration: `calibration.ts:47-60`, `:84-99`.
- Winter exposure: `machinery-system.ts:2555-2593`; `machineColdExposureLossPct`
  `machinery.ts:1525-1542`; `winterExposureEligible` stamped at
  `tools/registry/machinery.ts:1158`, `:1836` and `scenario.ts:600`.
- No-till refusal: `registry-work-orders.ts:531-540`; `set_tillage_system`
  `field-work.ts:1667`.
- Breakage: `tillageImplementBreakageHazard` `machinery-system.ts:1685-1705`.

Queries used: `"id": "subsoiler"`, `deepDepth|shankSpacing|deep_till`,
`deep_till|deepCompaction|rootingDepthCm`, `CALIBRATION_KINDS`,
`winterExposureEligible`, `set_tillage_system`, `TILLAGE_SYSTEM_CONFLICT`.

Evidence-class summary: all re-checked claims source-verified. One finding
corrected (SS-03), one new (NEW-01), three confirmed (SS-01, SS-02, SS-04).
No runtime probe was performed.
