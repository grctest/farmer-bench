# Stage 2 — Plan fanout

Drive `planPlantFanout` and `planHarvestFanout`; do they enumerate every zone with no skips or
duplicates?

**Verdict: Functional.** Both dedupe the target ids with a `Set` and return one outcome line per
requested zone, so no zone is duplicated and none is silently omitted; zones that cannot proceed
get an explicit `ok: false` line with a code.

## Evidence matrix

| Gate | Result |
|---|---|
| Exposed | Exported planners (`zone-fanout.ts:199-273, 276-351`). |
| Reachable | Live from planting (`registry-work-order-planting.ts:1850`) and harvest
  (`registry-work-order-harvest.ts:704`). |
| Executed | On zone-scoped or whole-field heterogeneous bookings. |
| Effective | `[...new Set(targetIds)].map(...)` (plant `:223`, harvest `:302`). |
| Observable | Outcome lines returned as `zoneResults` (`registry-work-order-harvest.ts:960`). |
| Settled | Plans feed the booked work order's zone list. |
| Repeatable | Pure. |

## Stage trace

- **Tool/schema:** `plant_crop`/`harvest_crop` zone args (`zoneId`, `zones[]`, `zone_ids[]`).
- **Registration/availability:** field-work domain, `realism_v1` zones.
- **Handler:** `planPlantFanout` (calls `validateZonePlant`) and `planHarvestFanout`
  (uses `isZoneHarvestReady`/`isZonePhiBlocked`).
- **Engine mutation:** none (planning only).
- **Scheduler/Night caller:** the plan gates the booking.
- **Persisted state/invariants:** booked zones recorded on the order (`order.zones`).
- **Observation/alert:** skip codes `ZONE_NOT_MATURE`, `ZONE_FAILED`, `ZONE_PHI_BLOCKED`,
  `ZONE_NOT_FOUND`, `ACRES_EXCEED_CROPPABLE`.
- **Ledger/NAV:** none at planning.
- **Source symbols:** `zone-fanout.ts#planPlantFanout`, `zone-fanout.ts#planHarvestFanout`.
- **Evidence class:** source-verified.
