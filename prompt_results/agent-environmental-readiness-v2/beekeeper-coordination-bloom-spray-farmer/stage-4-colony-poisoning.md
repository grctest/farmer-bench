# Stage 4 — Colony poisoning (beekeeper-coordination-bloom-spray farmer)

**Purpose.** Does `spray_adjacent` exposure actually damage colony strength and honey gain?

## What works

A drift roll hit at `bees.ts:1024-1056` applies `spray_drift_health_loss_points` (5, `apiary.json:30`) to colony health and calls `beekeeperFallout`. `siting.colonyHealthPerDay` for `SITING_SPRAYER_ROUTE` (0.375/day, `apiary-quality.ts:705-714`) is applied per tick (`bees.ts:1154-1167`). Both `sitingHazard` (0.15) and `driftExposureFactor` feed `nectarFlow` (`bees.ts:1057-1060,1112-1118`) and `forageWeather` (`:1128`), so honey gain drops; `valueCents` is also multiplied by `(1 - sitingHazard)` (`:1343-1349`). Notices record the hazard (`hiveHazardNotices`, `:1171-1184`). `source-verified`.

## What is broken / missing

No open finding specific to colony damage. The reachability qualification is F36-02 (a `near_bloom` hive beside a sprayed field takes no roll). The mechanic itself is real state mutation and settlement.

## How to fix

Apply the F36-02 geometry fix to broaden which physically adjacent hives receive the roll.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **fully functional** against current source: `spray_adjacent` hits health and honey gain. Works. Governing symbols re-verified in `src/`: `driftExposureForPlacement`, `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`, `certificationLowDriftTicketRecorded`, `PESTICIDE_STORAGE_CENTS_PER_L`. Leading caveat: [Medium] the bee-hazard yield factor is still a flat boolean and notice protection is field-wide.
