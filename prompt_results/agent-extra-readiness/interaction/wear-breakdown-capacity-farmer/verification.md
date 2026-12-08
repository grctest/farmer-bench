# Verification

## What was verified

- Wear is live and bounded: `applyMachineWear` (engine/machinery.ts:276-306),
  called from machinery-system.ts:499/521 and registry inputs.ts:1006.
- Capacity is fleet-derived and excludes grounded, out-of-service, laid-up and
  undelivered machines: `capacityResourcesForState`
  (engine/scheduler/capacity.ts:326-389).
- Breakdown sets `outOfService` and pauses the order
  (engine/machinery-system.ts:487-512, 544-554) with a visible reason.
- Repair downtime sets `readyTick` and returns the slot after it
  (tools/registry/machinery-repair.ts:256-319;
  engine/machinery-system.ts:1034-1055).
- Lay-up is priced in both the Night pass and the tool
  (engine/machinery-system.ts:2457-2512;
  tools/registry/machinery-logistics.ts:1520-1613).
- Standard scenario seeds a machine shed (engine/scenario.ts:129).

## What was not verified

- No dispatcher probe, `bun test`, model provider or lat CLI; no fixed-seed run.
- Profitability of the wear/repair economics was not assessed.

## Queries run

- grep `applyMachineWear|rollBreakdown|machineGrounded|repairQuoteCents|repairPartsDelayDays|MACHINE_LAY_UP_NOTICE|capacityResourcesForState`
  over `src/farmbench`.
- grep `repairDowntimeDays|readyTickAfterDays|partsDelayDays`.
- grep `machine_shed`.
- File reads of machinery.ts, machinery-system.ts, capacity.ts,
  machinery-repair.ts, machinery-logistics.ts, scenario.ts.

## Evidence summary

- `applyMachineWear` -> engine/machinery.ts:276
- `rollBreakdown` -> engine/machinery.ts:428
- `machineGrounded` -> engine/machinery.ts:705
- `repairQuoteCents` -> engine/machinery.ts:1025
- `repairPartsDelayDays` -> engine/machinery.ts:980
- `MACHINE_LAY_UP_NOTICE` -> engine/machinery-system.ts:2321
- `capacityResourcesForState` -> engine/scheduler/capacity.ts:326

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: **not re-probed**.

## Enhancement pass

Re-verified the two findings against current source; runtime not re-probed
(fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days).

- 11-F1: `capacityResourcesForState` `src/farmbench/engine/scheduler/capacity.ts:326-389`; serviceable filter `:355-362`; grounded subtraction `:363`; `GROUNDED_CONDITION = 40` `src/farmbench/engine/machinery.ts:636`; `machineWorkRateFactor` `:374-381`; dispatch consumption `src/farmbench/engine/scheduler/index.ts:1030`. Confirmed.
- 11-F2: `applyMachineLayUp` `src/farmbench/engine/machinery-system.ts:2404-2441`; `NO_COVERED_SHED` `:2428-2441`; cost `:2318`; `machine_shed` `src/farmbench/engine/scenario.ts:129-135`. Confirmed.
- Extra checks: `completeReadyRepairs` `machinery-system.ts:1034-1055` clears downtime without a posting (stage-7 note corrected); `isTruckMachine` `capacity.ts:219-231` already excludes grounded trucks; `lay_up_machine` tool path `tools/registry/machinery-logistics.ts:1390-1614` uses the same `machine_shed` lookup as the Night pass.

Could not verify: any fixed-seed run outcome (no dispatcher probe authorized);
profitability of wear/repair economics.

Queries used: `machineWorkRateFactor|groundedMachineCountForState|GROUNDED_CONDITION`;
`machineLaidUpForYear|applyMachineLayUp|SHED_SQ_FT_PER_IMPLEMENT`;
`capacityResourcesForState\(`; `workshopJobId|partsStatus|hasSpareParts`;
`laidUp: false|laidUp = false|laidUp !== true`; `machine breakdown` - all over
`src/farmbench`, plus reads of capacity.ts, machinery.ts, machinery-system.ts,
machinery-repair.ts, machinery-logistics.ts, scenario.ts.

Evidence summary: source-verified 2 (11-F1, 11-F2); runtime-probed 0;
committed-artifact 0; historical 0. Dispositions: confirmed 2, corrected 0,
invalidated 0, new 0.
