# Verification

## Fixed setup

- Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime: **not re-probed**. No dispatcher probe was authorized; no model provider, test suite,
  check chain or lat CLI was run.

## What was verified

Source-verified by reading the implementation:

- `stormTileBlowoutProbability` multiplies base risk by storm intensity (`tile-drainage.ts:517-556`).
- `applyTileBlowout` mutates condition/waterway and sets the blowout flag (`tile-drainage.ts:572-588`).
- `effectiveDrainageCoefficientMmPerDay` applies the 0.15 blowout factor (`tile-drainage.ts:185-203`).
- The blowout roll runs in the live agronomy settlement and its result is persisted
  (`agronomy-field-weather.ts:164-252`, `agronomy.ts:1498-1500`).
- `repair_tile` tool charges and clears the blowout (`infrastructure.ts:966-1057`).
- Scheduled repair completion charges only when cost remains (`crop-interventions.ts:177-209`).
- Sediment loss is added to erosion and debited from soil at Night (`agronomy.ts:1460-1484`).
- `repairTileBlowout` does not restore `waterwayCondition` (`tile-drainage.ts:591-599`).

## What was not verified

- A full 365-day profit outcome (not re-probed).
- That a particular seed actually triggers a blowout and that the queued work order executes to
  completion (requires dispatcher/season run).
- Runtime behaviour of the `manage_water_ops` outlet path.

## Queries used

- grep `repair_tile|waterwaySedimentLossForField|waterwaySedimentLossKgHa|applyTileBlowout|repairTileBlowout|tileBlowout|stormTileBlowout` over `src/farmbench`.
- grep `tile|drainage|blowout|waterway` in `src/farmbench/tools/registry/infrastructure.ts`.
- Read `tile-drainage.ts`, `agronomy-field-weather.ts`, `agronomy.ts:1380-1509`, `agronomy.ts:2100-2136`,
  `infrastructure.ts:875-1059`, `crop-interventions.ts:170-209`, `crop-operations.ts:1540-1584`,
  `lat.md/land-water.md`, `lat.md/weather.md`.

## Evidence summary

| Class | Count |
|---|---|
| source-verified | all findings (3) |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

Verdict: **Partially functional**.
