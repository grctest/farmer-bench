# Orientation — zone state, acreage, field quality, NAV

**Audit lens:** 05 zone rollup farmer  
**Stage verdict:** Gap: zone quality unreadable  
**Evidence:** source-verified

## What the design promises

Prompt 3.1 asks whether the agent sees per-zone soil/crop state, acreage, field quality and NAV breakdown.

## What I checked against current source

- Zone acreage/soil readers exist (`lat.md/engine-support.md#Zones and spatial readers`) (source-verified).
- `get_grid_status` omits `qDayByZone`/`nutrientQByZone` (source-verified).
- NAV breakdown is available via scoring reports (source-verified).

## Verdict

Gap: zone quality unreadable.

## Related findings

F2
