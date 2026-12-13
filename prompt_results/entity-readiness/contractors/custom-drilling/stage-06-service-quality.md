# Stage 6 - Quality of service and enabling-tool gates

Verdict: **Fully functional** for the gates that stay live in the enabling action; the booking-recovery part is **partially functional** (DRL-03, DRL-05).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Rejection names `plant_field` | `ENABLING_TOOL_REQUIRED` carries `enablingTool: 'plant_field'` for both `plant` and `drill` | source-verified: `src/farmbench/tools/registry/machinery/hire-contractor.ts:250-276` |
| Seed availability stays live | `requireSeedInventoryForPlantOrder` runs on the proposed order; shortage returns `INSUFFICIENT_INVENTORY` with `enablingTool: 'order_input'` | source-verified: `src/farmbench/tools/registry-work-order-planting.ts:1553`; `src/farmbench/engine/input-market.ts:1454-1468` |
| Soil temperature stays live | cold seedbed warns; zero predicted germination is a hard `COLD_SEEDBED_ZERO_YIELD` | source-verified: `registry-work-order-planting.ts:1388-1410`; `src/farmbench/engine/varieties.ts:361-375` |
| Frost stays live | `FROST_RISK` requires an explicit override; seeded forecast is authoritative and a caller forecast is ignored | source-verified: `registry-work-order-planting.ts:1482-1509`; `lat.md/scheduler.md:118` |
| Trafficability stays live | untrafficable field is `FIELD_NOT_TRAFFICABLE` unless `trafficOverride` | source-verified: `registry-work-order-planting.ts:832-841` |
| Rotation/plant-back stays live | plant-back residue is `PRECONDITION_FAILED`; rotation verdict is returned with the order | source-verified: `src/farmbench/tools/registry/field-work.ts:329-370`; `registry-work-order-planting.ts:1457-1485` |
| No caller-supplied stand/seed label bypass | stand is created only by completion; seed request is derived from the catalog rate and lots, not a caller label | source-verified: `registry-work-order-planting.ts:1509-1560,1585-1630` |
| Population/quality persisted | `effectData` carries `seedUnits`, `seedUnit`, `populationFactor`, `seedQuality`, `seedExpenseCents`, `seedFrostGated`, `bookingId`, optional variety and depth/population settings | source-verified: `registry-work-order-planting.ts:1329-1371,1509-1530` |
| Blocked drilling leaves the booking recoverable | a failed `plant_field` returns the unmodified input state (transactional), so the booking is untouched | source-verified: `registry-work-order-planting.ts:876-891,1538` |
| Recoverable at Night | the booking defers up to three nights, then forfeits 25% and -3 standing | source-verified: `src/farmbench/engine/coop-system.ts:924-960` (DRL-05) |
| A cancelled/failed plant order does not free the booking | `BOOKING_ALREADY_USED` matches any plant order with the id regardless of status | source-verified: `registry-work-order-planting.ts:233-247` (DRL-04) |

## Notes

- `plant_field` is the only place seed and soil/frost gates run; the hire waives none of them. That matches the intent that the hire secures capacity while the farmer still governs seed and temperature.
- The hire itself does not warn that the booked week may be too cold; the agent learns only when it tries to plant.
- A blocked drilling does not refund or release the booking, so the window/deferral clock decides whether the paid reservation is recovered or forfeited.
