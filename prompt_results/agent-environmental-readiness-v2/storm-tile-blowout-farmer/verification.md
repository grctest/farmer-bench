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

## Enhancement pass

Every material claim was re-derived from current source. No runtime probe; the fixed setup
(seed 42, current ruleset, "standard diversified farm", 365 days) is recorded as runtime not
re-probed.

- Re-verified: F-49-H1 (`tile-drainage.ts:572-599`), F-49-M1 (`agronomy.ts:1460-1467`), and the
  positive parts of the stage docs (`tile-drainage.ts:185-203,465-556,618-658`;
  `agronomy-field-weather.ts:70-98,160-252`; `infrastructure.ts:878-1057`;
  `crop-interventions.ts:177-219`).
- Corrected: F-49-L1 - `manage_water` is registered (`tools/livestock/livestock.ts:142`); it is the
  livestock water tool, so the drainage hint is wrong-domain rather than naming a nonexistent tool.
- New: NEW-01 - `get_drainage_status` (`infrastructure.ts:887-902,936-953`) shows a blowout
  probability from regional weather with no drought suppression, while the live roll
  (`agronomy-field-weather.ts:137-145,177-190`) uses field-local weather and zero rain in drought.
- Could not verify: a 365-day profit outcome, an actual blowout on a given seed, and end-to-end work
  order execution (require a dispatcher/season run, not authorized).
- Queries used: read `tile-drainage.ts:150-389,390-689`, `agronomy.ts:1435-1514`,
  `infrastructure.ts:870-1059`, `agronomy-field-weather.ts:60-259`,
  `crop-interventions.ts:165-219`, `observability.ts:2415-2454`, `lat.md/land-water.md:95-105`;
  grep `repair_tile|waterwaySedimentLossForField|applyTileBlowout|repairTileBlowout|tileBlowout`,
  `manage_water`, `manage_water_ops`, `blowoutProbabilityForField`.
- Evidence classes: source-verified for all findings including NEW-01; committed-artifact 0;
  runtime-probed 0 (runtime not re-probed); historical 0.
