# Stage 2 - Work enabled and compatibility

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Tank bound to a herd as its cooler | `src/farmbench/tools/livestock/registry-livestock.ts` (`herd.tankMachineId`, `bulkTankServiceable`) | source-verified |
| 2,000 L caps held milk; full tank blocks milking | registry-livestock (`TANK_FULL`, `capacityL`, `usedL`) | source-verified |
| Unserviceable/missing bound tank fails closed | registry-livestock (`COOLER_UNAVAILABLE`, enabling `repair_machine`) | source-verified |
| Configure binds tank settings per unit | `src/farmbench/engine/machinery.ts#checkMachineConfigure`; `src/farmbench/tools/registry/machinery-configure.ts` | source-verified |
| Capacity is not catalog-only | catalog `milk_capacity_l` is copied onto the machine and read by the `TANK_FULL` gate | source-verified |

## Notes

- An over-capacity delivery is refused with `TANK_FULL` and the used/capacity figures, not silently accepted.
- The tank's `construct` capability is the catalog declaration; the storage/cooling loop is the herd-bound path.

