# Stage 5 — Advance

Question: does `advanceAllZones` advance each planted zone once per tick, with none skipped or double-stepped?

## What works

- **source-verified** `crop-zones.ts#advanceAllZones` (:824-844) is `zones.map(zone => advanceZoneTick(zone, input))` - exactly one call per zone per invocation, with shared soil temperature and an optional Night vernalization delta applied only to vernalizing stands.
- **source-verified** its live caller is the agronomy tick (`engine/agronomy.ts:2124`), invoked once per phase by the canonical system order, so each zone advances once per tick.
- **source-verified** failed/killed zones are stamped by `evaluateCropKillGates` inside `advanceZoneTick`, and the shared gate is the same one used by whole-field stands.

## Gaps

- The per-zone input is field-level weather (one `soilTempC`, `tMinC`, `tMaxC` for all zones), so zones do not get local weather despite having their own soil.
- A zone with no stand is still run through `advanceZoneTick`; the function must no-op for it (check inside), which is a hidden assumption rather than a filter.

## Fix

- Pass per-zone weather from the zone soil/cell inputs, and filter to zones with a stand before advancing (with a test that the count is unchanged).
