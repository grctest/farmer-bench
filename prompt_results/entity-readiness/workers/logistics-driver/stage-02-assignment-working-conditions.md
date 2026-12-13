# Stage 2 - Best and worst assignment and working conditions

Stage verdict: **Partially functional**.

A rested, skilled driver with a legal load is the best case; overload, frost-axle breach and
sub-skill binding each reject with a specific code. The worst-case CDL scenario cannot occur
because no destination is past the exemption, and the weight gates use one fixed bushel weight.

## Trace

| Gate | Evidence (source-verified) |
|---|---|
| Skill floor | `HAUL_MIN_SKILL = 0.5` ([[src/farmbench/engine/scheduler/index.ts]] 198); activation `INSUFFICIENT_SKILL` (registry-work-order-activation.ts:401-414). |
| Specialty | `SPECIALTY_FOR_OPERATION.haul = machine_operator` (scheduler/index.ts:249-271); enforced at 339-372 and at activation 456-490. |
| CDL / exemption | [[src/farmbench/engine/task-assignments.ts#cdlGateForHaul]] (318-349) via `evaluateWorkSafety` (`truck_transport` needs `cdl` only when outside the exemption, safety.ts:102-116); `FARM_CDL_EXEMPT_MILES = 150` (215), `haulWithinCdlExemption` (307-316). |
| Distance source | [[src/farmbench/tools/registry-work-order-activation.ts#regulatoryHaulDistanceKm]] (122-126) from the persisted destination; caller `distanceKm` is echoed as ignored (545-570). |
| Payload | 25 short tons - `TRUCK_PAYLOAD_SHORT_TONS` (elevator.ts:29-38), catalog `payload_tons: 25` (equipment.json:263), activation `PAYLOAD_EXCEEDED` (scheduler/index.ts:515-540). |
| Frost axle | `axleLimitLb` returns 15,000 lb in months 2-4 (calibrated-livestock.ts:527-533, 578-581); `AXLE_FROST_LIMIT` at activation (580-610) and in `haulComplianceVerdict` (scheduler/index.ts:462-480). |
| GVW | 80,000 lb (calibrated-livestock.ts:537); `GVW_BREACH` (scheduler/index.ts:462-480). |
| Queue / fuel visibility | `queueWaitHours`/`queueIdleCents` returned by the haul action (registry/logistics.ts:1270-1288); `usableL`/`lowReserve` in the crew observation (observe-views.ts:4020-4040) and fuel reserve in [[src/farmbench/engine/machinery.ts#lowFuelReserveObservation]] (1535-1553). |

## Findings

- **LOG-01 (Medium)** - the weight gates weigh all crops at 56 lb/bu.
- **LOG-02 (Medium)** - no destination is outside the 150-mile exemption (max 42 km / 26 miles).
- **LOG-05 (Low)** - GVW compares payload to 80,000 lb without the truck's tare, and the
  activation frost check clamps bushels to `truckCapacityBu()` first.
