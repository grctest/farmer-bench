# Verification — 10 zone observability settlement

## What was verified

- `advanceAllZones` has a live caller in agronomy (`agronomy.ts:2103`), advances each croppable
  zone once per phase with `gddScale` 0.25 (0 on frost) (`agronomy.ts:2099-2118`).
- `plantZone`/`harvestZone` target one zone (`crop-zones.ts:548, 999`) and are driven by
  `applyZoneDECommit` from the scheduler loop (`scheduler/index.ts:1064-1090`).
- `planPlantFanout`/`planHarvestFanout` dedupe ids and return one line per zone
  (`zone-fanout.ts:223, 302`).
- `mixedFieldNotice` head-lines skipped zones (`zone-fanout.ts:155-169`).
- `applyZoneCompletion` is idempotent via `committedZones` (`zone-commit.ts:75-77`); the
  zone-commit cache is notified on commits (`scheduler/index.ts:1096`).
- `get_zone_detail` exposes per-zone state (`tools/registry/observability.ts:1186`).

## What was not verified

- No `bun` probe or dispatcher run: per-zone settlement counts are derived, not observed.
- The economic cost of a silently skipped harvest zone.

## Queries used

- `rg -n "advanceAllZones|plantZone|harvestZone|planPlantFanout|planHarvestFanout|mixedFieldNotice|applyZoneCompletion" src/farmbench -g '*.ts'`
- `rg -n "qDayByZone|zoneCropValues" src/farmbench -g '*.ts'`

## Evidence summary

| Class | Count |
|---|---|
| source-verified | all claims |
| committed-artifact | none |
| runtime-probed | none |
| historical | none |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
Runtime not re-probed.
