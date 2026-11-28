# Stage 2 — Plan fanout

`src/farmbench/engine/zone-fanout.ts#planPlantFanout:141-187` and `#planHarvestFanout:190-245` emit one `ZoneOutcomeLine` per target id with per-zone gate codes. `[SOURCE]`

## `--seed 1` probe [RUNTIME]

- `planPlantFanout(zones, ['Z-01'], {cropId:'corn', day:100, ...})` → `[{zoneId:'Z-01', ok:true}]`.
- `planHarvestFanout(zones, ['Z-01'], 200, 0)` → `[{zoneId:'Z-01', ok:false, code:'ZONE_NOT_MATURE'}]`.
- Duplicate id input `['Z-01','Z-01']` → two `ok:true` lines (F4).

## Caller chain

`parseZoneScope:35-90` resolves scope and dedups its own ids (`:77`); tool handlers in `tools/registry-work-order-planting.ts:1581` and `registry-work-order-harvest.ts:664` call the planners and attach `mixedFieldNotice`. `[SOURCE]`

## Verdict

PASS on coverage of distinct zones; LOW finding F4 for duplicate caller ids. Fix: dedup inside both planners.
