# Stage 3 — Per-zone planting

**Verdict: fully functional.** Zone scoping, fan-out planning, acre bounds, seed units and mixed-field notices are enforced through a real work order.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `plant_field` with zone scope (`zones`/`zoneId`) | source-verified |
| Reachable | pass | seed inventory, planting window, zone exists | source-verified |
| Executed | pass | `parseZoneScope` (`zone-fanout.ts:82`), `planPlantFanout` (192), `bindRunnableCropWorkOrder` (`registry-work-order-zones.ts`), `plantZone` (`crop-zones.ts`) | source-verified |
| Effective | pass | `validateZonePlant` (322) checks stand/acre bounds; seed/acre converted; each zone stand written | source-verified |
| Observable | pass | `mixedFieldNotice` (148) when zones disagree; per-zone results | source-verified |
| Settled/durable | pass | seed consumed by total zone acres; zone stands persist | source-verified |

## Trace

- Engine: `parseZoneScope`, `planPlantFanout`, `mixedFieldNotice` (`zone-fanout.ts`), `plantZone`, `validateZonePlant` (`crop-zones.ts`), `bindRunnableCropWorkOrder` (`registry-work-order-zones.ts`).
- Persisted state: `zone.cropStand`, `zone.cropId`, seed inventory.
- Observation: zone list and mixed-field notice.
- Ledger/NAV: seed and work-order cost.

## Notes

Zone planting is a work-order path, not a helper side effect; `mixedFieldNotice` surfaces a heterogeneous field rather than silently averaging.
