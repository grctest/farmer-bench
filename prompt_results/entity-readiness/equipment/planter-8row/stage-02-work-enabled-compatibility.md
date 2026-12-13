# Stage 2 - Work enabled and compatibility

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| `plant` work order binds the planter, a tractor of at least 75 hp, an operator and seed | `src/farmbench/engine/scheduler/work-orders.ts`; `src/farmbench/tools/registry-work-orders.ts`; `src/farmbench/tools/registry-work-order-activation.ts` | source-verified |
| Horsepower floor enforced with a specific code | `src/farmbench/engine/machinery.ts#checkMachineConfigure` (`IMPLEMENT_INCOMPATIBLE`, reason names required/available hp) | source-verified |
| Catalog asserts a tractor can pull it | `src/farmbench/catalog/equipment.ts#assertNoOrphanImplements` (75 hp <= `utility_tractor_75`) | source-verified |
| Attachment/switch time 0.5 h at 8 kph | `src/farmbench/engine/machinery.ts#ATTACH_SWITCH_HOURS`, `#SWITCH_TRAVEL_KMH`, `#checkMachineConfigure` | source-verified |
| No seed -> no stand | `registry-work-orders.ts` seed checks; stage 5 | source-verified |
| Single `plant` registration | `src/farmbench/tools/registry/field-work.ts` (`plant_field`) | source-verified |

## Notes

- An underpowered tractor is refused before the order exists, and the reason states the hp gap.
- The planter cannot work unattached: activation resolves the implement against the bound power unit and the operation's capability.
- No shadow `plant` registration was found.
