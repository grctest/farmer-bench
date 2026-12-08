# Verification - controlled drainage outlet

## Fixed evidence setup

Seed **42**, current ruleset, "standard diversified farm", horizon **365 days**. No
harness/dispatcher probe (not authorized); runtime **not re-probed**.

## What was verified

Read the prompt's design docs, then traced source:
`engine/water-operations.ts`, `engine/tile-drainage.ts`,
`engine/agronomy-field-weather.ts`, `engine/agronomy.ts`, `engine/work-windows.ts`,
`engine/observe-views.ts`, `engine/infrastructure-service.ts`,
`tools/registry/water-operations.ts`, `tools/registry/infrastructure.ts`,
`tools/registry/water.ts`.

## What could not be verified

- A fixed-seed controlled-vs-free outlet yield/work-window/leaching comparison
  (F-D2 remains open; requires the harness).
- The monetary value of retained water (drought buffer vs. waterlogging) - context
  dependent and unmeasured.

## Commands / queries

`rg` is unavailable (`rg: command not found`); equivalent Grep tool / `grep -rn`:

- `setDrainageOutlet|setDrainageBlocked|controlledDrainageRetention|effectiveDrainageCoefficientMmPerDay|outletControl|outletBlocked`
- `trafficabilityGain|drainageNightEffects|controlledDrainageRetention|effectiveDrainageCoefficientMmPerDay`
- `trafficable` / `waterMm|wfps|WFPS` in `agronomy.ts`
- `drainage|outlet` in `tools/registry/water.ts`

## Evidence-class summary

| Class | Count |
| --- | --- |
| source-verified findings | 4 |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

The prompt note's F-D1 (outlet fields not projected) does **not** reproduce:
`tools/registry/infrastructure.ts:925-948` and `observe-views.ts:562-567` project
`outletControl`, `outletBlocked`, `outletSetDay` and `retentionPct`.

## Findings by severity

Critical 0, High 0, Medium 1 (FD-01), Low 3 (FD-02..FD-04).

## Enhancement pass

Re-verified in current source (runtime not re-probed; seed 42, current ruleset, "standard
diversified farm", 365 days):

- `water-operations.ts:637-674` (`setDrainageOutlet`), `:677-700` (`setDrainageBlocked`),
  `:703-716` (`controlledDrainageRetention`).
- `tile-drainage.ts:8-18` (`outletControlFactor`), `:185-203`
  (`effectiveDrainageCoefficientMmPerDay`, age-0 call at `:193`), `:465-510` /
  `:517-560` (blowout helpers passing `outletSetDay` as "now"), `:42-43` (`outletSetDay`).
- `agronomy-field-weather.ts:303-351` (real `clock.day` into retention and soil flux).
- `tools/registry/water-operations.ts:248-309` (outlet/block/unblock handlers; blocked write at
  `:288-298`); `tools/registry/infrastructure.ts:915-959` (status projection: age-0 effective
  coefficient beside age-aware `retentionPct`); `observe-views.ts:556-571`.

Could not be re-verified: fixed-seed controlled-vs-free yield/work-window comparison (F-D2), and
the monetary sign of retained water (drought buffer vs waterlogging). Both need the harness.

Queries used: `grep` for `outletControl`, `outletSetDay`, `controlledDrainageRetention`,
`effectiveDrainageCoefficientMmPerDay`, `setDrainageBlocked`, `outletBlocked`; direct `read` of the
files above.

Evidence-class summary: 4 findings source-verified (all confirmed); 0 committed-artifact; 0
runtime-probed; 0 new.
