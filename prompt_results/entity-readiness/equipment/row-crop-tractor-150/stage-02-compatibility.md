# Stage 2 - Work enabled and compatibility

Verdict: **Fully functional** (source-verified).

## Claim under test

The tractor carries `transport_machine` and powers 150/200-hp implements;
`checkMachineConfigure` enforces the T2 power ceiling; attach 0.5 h and header 1 h with 8 kph
switch travel; a 200-hp implement cannot silently bind; a compatible implement drives a persisted
crop or haul outcome.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `transport_machine` | catalog capabilities; `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | source-verified |
| 150-hp ceiling | `src/farmbench/engine/machinery.ts#checkMachineConfigure` (885-1000): refuse when `powerHp < requiredPowerHp` | source-verified |
| Enforced at configure | `src/farmbench/tools/registry/machinery-configure.ts` 225 | source-verified |
| Enforced at activation | `src/farmbench/tools/registry-work-order-activation.ts` 1482-1512 | source-verified |
| Attach 0.5 / header 1 | `machinery.ts#ATTACH_SWITCH_HOURS` (814), `#HEADER_SWITCH_HOURS` (816), 970-974 | source-verified |
| Switch travel 8 kph default / catalog 30 | `#SWITCH_TRAVEL_KMH` (819), `#travelSpeedKphFor` (843-860) | source-verified |
| Capability match | `checkMachineConfigure` 940-955 | source-verified |
| Header mount gate | 956-968 | source-verified |
| Persisted crop/haul outcome | work-order completion in `src/farmbench/engine/crop-operations.ts` / `crop-completion.ts`, keyed by order id | source-verified (call path) |

## Notes

A 200-hp implement against the 150-hp unit is refused with `IMPLEMENT_INCOMPATIBLE` and both
horsepower figures in the reason. The refusal happens before any switch hours are charged. This is
the intended gate: the T2 tractor is a 150-hp power unit, so "150/200-hp implements" in the brief
can only mean implements up to its rating.
