# Stage 7 — Live callers

Question: are `qDayRollup`, `zoneCropValues` and `rollupZoneScalars` reached from a tick or scoring path, or only from tests?

## What works

- **source-verified** `qDayRollup` - live caller: `spatial/grid-tick.ts:1421` (Night close), reached from the agronomy tick.
- **source-verified** `zoneCropValues` - live caller: `engine/scoring.ts:1467` (`cropAssetValues`), reached from `computeNav`/`scoreFarmRun`.
- **source-verified** `rollupZoneScalars` - live caller: `engine/field-zones.ts:555` (`createFieldZones`), reached from the zone-writing tool/facade (`applyFieldZones`).

## Gaps

- `qDayForCell` has no live caller (stage 2) - the one named helper that is test-only.

## Fix

- Delete or reconcile `qDayForCell` with `closeDayCell`.
