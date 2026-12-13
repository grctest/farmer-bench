# Stage 4 — Plant

Question: drive `plantZone` per planned zone; is every intended zone planted exactly once?

## What the source shows

- `plantZone` (`src/farmbench/engine/crop-zones.ts:484`) validates first and throws on an invalid zone; on success it replaces exactly the matching zone's stand (`zones.map(zone => zone.id !== input.zoneId ? zone : ...)`).
- The live settlement is `applyZoneDECommit` (`src/farmbench/engine/crop-zone-commit.ts:747`), case `plant`: it finds the zone, short-circuits when an active stand already exists (`crop-zone-commit.ts:793-801`), then calls `plantZone`/`replantZone` (`crop-zone-commit.ts:900-948`).
- The commit loop calls it once per `newlyCompletedZones` (`src/farmbench/engine/scheduler/index.ts:1137-1167`); the bit is then set by `commitZone` and re-committing is a strict no-op (`src/farmbench/engine/scheduler/work-orders.ts:1372-1384`).
- Booking restricts `order.zones` to plantable zones when at least one passes (`bookedIds = plantable.length > 0 ? plantable : scope.zoneIds`, `src/farmbench/tools/registry-work-order-planting.ts:1910-1914`).

## Gaps

- When **no** zone passes the plan, the order books `scope.zoneIds` anyway. On completion each zone is marked committed and emits `ZONE_COMPLETE` (`src/farmbench/engine/scheduler/zone-commit.ts:85-95`) even though `applyZoneDECommit` skips planting (validation error path or the active-stand guard).
- Unexpected `plantZone` validation failures are rethrown as a fatal `Error` (`crop-zone-commit.ts:966-978`), not converted to a skip line; a window/soil change between booking and completion can abort the tick instead of skipping.
- Seed cost is posted for `bookedIds` up front (`registry-work-order-planting.ts:2165-2185`) even if a later zone plant is skipped, with no reconciliation.

## Verdict

**Partial.** Each intended zone is planted at most once (active-stand guard + commit bit), but "exactly once" is not guaranteed: a booked zone can commit without planting, silently, while its seed cost was already posted.
