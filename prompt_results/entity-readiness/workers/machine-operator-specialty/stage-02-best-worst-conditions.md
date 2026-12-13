# Stage 2 - Best and worst working conditions and assignment

Stage verdict: **Fully functional** technically.

The binding path reads the specialty, machine condition, lay-up, delivery, service, cold/fuel state, field trafficability and worker availability before binding, and every bad condition is refused with a specific code and enabling tool rather than silently accepted.

## Trace

| Condition | Gate (source-verified) |
|---|---|
| Grounded (< 40) | `machineGrounded` -> `MACHINE_OUT_OF_SERVICE`, `repair_machine` (machine-capability.ts:205-220; machinery.ts:689). |
| Laid up | `MACHINE_LAID_UP`, `unlay_machine` (machine-capability.ts:172-190). |
| Cold start | `COLD_START_REFUSED`, `refuel` (machine-capability.ts:270-292; `coldStartFailureRisk`, machinery.ts:1653+). |
| Fuel at reserve | `FUEL_EMPTY`, `refuel` (machine-capability.ts:293-320; `FUEL_TANK_RESERVE_L = 5`, machinery.ts:1461). |
| Service overdue | `DUE_SERVICE`, `schedule_maintenance` (machine-capability.ts:237-248; machinery.ts:277-290). |
| Undelivered / lease expired | `MACHINE_NOT_DELIVERED` (machine-capability.ts:150-170, 227-236). |
| Wrong field (pivot) | `WRONG_FIELD`, `configure_machine` (machine-capability.ts:340-360). |
| Header mismatch | `IMPLEMENT_INCOMPATIBLE` with priced loss data (machine-capability.ts:900-960; harvest.ts:454-470). |
| Trafficability | Scheduler pauses with the field/infrastructure reason and an enabling tool (scheduler/index.ts:959-990). |
| Worker capacity | `operatorQualifiedForOperation` (skill, specialty, daily band, availability) (scheduler/index.ts:287-415). |

## Findings

None.
