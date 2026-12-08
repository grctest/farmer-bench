# Verification

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## What was verified (source-verified)

- Deadline and status logic: `water-rights.ts:927`, `959-975`.
- Burst decision and 21-day window: `water-rights.ts:941-944`, `991-1010`.
- Night coldSnap wiring and stamp persistence: `agronomy-field-weather.ts:253-302`,
  `agronomy.ts:2123-2136`.
- Automatic cost posting and double-charge guard: `agronomy-charges.ts:29-63`,
  `infrastructure.ts:631-689`.
- Repair/clear/recovery: `water-rights.ts:1035-1107`, `infrastructure.ts:599-693`.
- Winterisation tool and completion stamp: `field-work.ts:475-481`,
  `registry-work-orders.ts:2277-2349`, `water-rights.ts:1139-1160`,
  `crop-completion.ts:1697-1699`.
- `servicePivot` does not winterise: `water-operations.ts:600-634`.

## What was not verified

- A full 365-day profit outcome.
- That a specific seed produces a post-day-280 freeze in the same year.
- Runtime scheduling of the winterise work order to completion.

## Queries used

- grep `WINTERISATION_DEADLINE_DAY|winterisationStatus|burstPipeOutcome|BURST_PIPE_REPAIR_COST_CENTS|hasIrrigationSystem|BURST_REPAIR_WINDOW_DAYS|clearBurstFromField|pipeBurstIrrigationGate|PIPE_BURST_IRRIGATION_CODE`.
- grep `servicePivot|winteris|PIVOT_SERVICE`.
- grep `applyBurstToField|burstCostPosted|repair_burst_pipe|winterise_irrigation`.
- Read `water-rights.ts:920-1169`, `water-operations.ts:590-649`, `agronomy-charges.ts`,
  `agronomy.ts:2100-2136`, `infrastructure.ts:530-699`, `field-work.ts:470-549`,
  `registry-work-orders.ts:2270-2349`, `machine-capability.ts:1015-1059`,
  `lat.md/land-water.md`.

## Evidence summary

| Class | Count |
|---|---|
| source-verified | 2 findings |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

Verdict: **Partially functional**.

## Enhancement pass

Re-verified against current source (no runtime probe, no bash):

- `WINTERISATION_DEADLINE_DAY`, `winterisationStatus`, `burstPipeOutcome`, `hasIrrigationSystem`,
  `applyWinteriseCompletion` - `src/farmbench/engine/water-rights.ts:926-1161`.
- Night burst wiring - `src/farmbench/engine/agronomy-field-weather.ts:253-302`;
  `src/farmbench/engine/agronomy.ts:2120-2164`.
- Automatic charge and repair guard - `src/farmbench/engine/agronomy-charges.ts:29-63`;
  `src/farmbench/tools/registry/infrastructure.ts:596-694`.
- `servicePivot` and its route - `src/farmbench/engine/water-operations.ts:599-634`;
  `src/farmbench/tools/registry/water-operations.ts:209-247`.

Could not be verified: a full 365-day profit outcome; that a specific seed produces a post-day-280 freeze; runtime scheduling of the winterise work order (runtime not re-probed).

Queries used (grep tool): `servicePivot|PIVOT_SERVICE_COST_CENTS|PIVOT_SERVICE_GAIN`.

Evidence-class summary: 3 source-verified findings (2 confirmed + 1 new); 0 committed-artifact; 0 runtime-probed; 0 historical.
