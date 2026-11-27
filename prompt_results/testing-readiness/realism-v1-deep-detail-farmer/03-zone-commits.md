# 03 — Zone commits and proportional effect

**Result: REACHABLE. Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/scheduler.md#Coverage encoding and zone commits`: `zoneFactor = factor^(zoneAcres/orderAcres)` composes to the legacy whole-field effect.

## Observed implementation

- `src/farmbench/engine/scheduler/zone-commit.ts:43-46` — `zoneFactor(legacyFactor, fraction)` returns `legacyFactor ** fraction` for positive factors; matches the documented composition.
- `src/farmbench/engine/scheduler/zone-commit.ts:65-91` — `applyZoneCompletion` checks `isZoneComplete`, enforces idempotence via `committedZones` (`:74-76`), computes `fraction = zone.acres / order.acres` (`:77-79`), applies `applyProportionalFieldEffect` for committable ops (`:81-83`) and emits `ZONE_COMPLETE`.
- `src/farmbench/engine/scheduler/zone-commit.ts:94-100` — `applyProportionalFieldEffect` is a **module-private** function (not exported). The prompt cites it as if public; reachability is through `applyZoneCompletion` (F-2).

## Assessment

The composition math and idempotent zone bit are present. No probe confirmed that summing zone effects equals the legacy whole-field multiplier numerically.
