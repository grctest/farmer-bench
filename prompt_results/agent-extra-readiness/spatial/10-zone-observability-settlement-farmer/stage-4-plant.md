# Stage 4 — Plant

Drive `plantZone` per planned zone; is every intended zone planted exactly once?

**Verdict: Functional.** `plantZone` writes exactly one zone and the commit path is idempotent
per zone.

## Evidence matrix

| Gate | Result |
|---|---|
| Exposed | `plantZone` (`crop-zones.ts:466-573`). |
| Reachable | Live from `applyZoneDECommit` (`crop-zone-commit.ts:349`) per completed zone
  (`scheduler/index.ts:1084`). |
| Executed | On zoned planting work-order completion. |
| Effective | `zones.map(zone => zone.id !== input.zoneId ? zone : {...stand})` mutates one zone
  only (`crop-zones.ts:548-572`). |
| Observable | Zone stand/status via `get_zone_detail`. |
| Settled | `writeZones` persists the zone array (`crop-zone-commit.ts:485`).
| Repeatable | Idempotent: an active stand returns state unchanged (`crop-zone-commit.ts:222-230`). |

## Stage trace

- **Tool/schema:** `plant_crop` with zone scope.
- **Registration/availability:** field-work domain; zones present.
- **Handler:** `plantZone` / `replantZone` via `applyZoneDECommit`.
- **Engine mutation:** one zone's `cropStand`, `standStatus`, population, seed lot, history.
- **Scheduler/Night caller:** scheduler zone-complete loop (`scheduler/index.ts:1058-1091`).
- **Persisted state/invariants:** zone array on the field; `validateZonePlant` runs first
  (`crop-zones.ts:470-473`).
- **Observation/alert:** stand visible per zone.
- **Ledger/NAV:** valuation terms attached (`zoneValuationFor`, `crop-zones.ts:442-458`), so the
  growing book is not marked at zero; NAV via `zoneCropValues`.
- **Source symbols:** `crop-zones.ts#plantZone`, `crop-zone-commit.ts#applyZoneDECommit`.
- **Evidence class:** source-verified.

Fan-out calls `plantZone` once per completed zone; the commit bit prevents re-entry.
