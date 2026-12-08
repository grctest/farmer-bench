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

## Enhancement pass

Re-verified in place against current `src/farmbench` (no bash, no bun, no dispatcher).

- **Re-verified (source-verified):** `applyZoneDECommit` harvest early returns
  (`crop-zone-commit.ts:433-447`) and its other post-commit exits (`:435-436`, `:448-456`,
  `:475-482`); scheduler ordering bit-before-effect (`scheduler/index.ts:1056-1098`);
  `applyZoneCompletion` idempotency (`scheduler/zone-commit.ts:66-96`); harvest booking
  fallback and response-only notice (`registry-work-order-harvest.ts:704-727`, `:948-970`);
  fan-out dedupe and skip head-lining (`zone-fanout.ts:155-178`, `:199-273`, `:276-351`);
  zone advance caller and cadence (`agronomy.ts:2099-2118`); one-zone targeting in
  `plantZone`/`harvestZone` (`crop-zones.ts:548-572`, `:991-1032`); zone lot id
  (`crop-zones.ts:1131`); inventory id uniqueness invariant (`state/invariants.ts:1270-1273`);
  `gridTickEnabled` (`grid-tick.ts:328-332`); `get_zone_detail` registration
  (`tools/registry/observability.ts:1183-1191`).
- **Could not be re-verified:** runtime per-zone settlement counts and the economic cost of a
  skipped harvest zone (no probe authorized; runtime not re-probed). The
  `gridTickEnabled`-for-`standard` claim in the README setup note is stale (see README).
- **Read/grep queries used:** `grep ZONE_SETTLE_SKIPPED|ZONE_NOT_MATURE|ZONE_PHI_BLOCKED`,
  `grep newlyCompletedZones`, `grep harvestToInventory`, `grep SPATIAL_DEFAULTS`,
  `grep realism_v1`, `grep mixedFieldNotice`, `grep planHarvestFanout|planPlantFanout`,
  `grep moistureDiscountCents|nutrient export`, plus direct reads of `crop-zone-commit.ts`,
  `scheduler/zone-commit.ts`, `scheduler/index.ts:1020-1129`, `crop-zones.ts:420-573,
  660-729, 960-1159`, `zone-fanout.ts`, `registry-work-order-harvest.ts:680-985`,
  `agronomy.ts:2080-2139`, `observability.ts:1170-1269`, `harvest.ts:800-879`,
  `state/invariants.ts:1250-1289`, `lat.md/spatial-realism.md`, `lat.md/crops.md`,
  `lat.md/engine-support.md`.
- **Evidence classes:** source-verified for every claim in this pass; committed-artifact,
  runtime-probed and historical: none.
