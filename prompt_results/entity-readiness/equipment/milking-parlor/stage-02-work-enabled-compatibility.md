# Stage 2 - Work enabled and compatibility

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Milking is a tool-driven collect (`manage_livestock` action `collect`, product `milk`) with a normalized schema (cow IDs, herd) | `src/farmbench/tools/livestock/registry-livestock.ts` (dairy collect branch) | source-verified |
| A delivered parlor (or serviced robotic milker) is required | registry-livestock (`PREREQUISITE`, `prerequisite: milking_parlor`, enabling `buy_machine`) | source-verified |
| Six stalls cap concurrent cows | registry-livestock (`stalls = parlor.parlorStalls ?? 6`; `PARLOR_OVER_CAPACITY`; session cap `PARLOR_BUSY`) | source-verified |
| Operator hours scale with head and persisted cadence | `src/farmbench/engine/machinery.ts#parlorMilkingHours`, `#PARLOR_HOURS_PER_40_COWS` | source-verified |
| Configure binds options and parlor settings per unit | `src/farmbench/engine/machinery.ts#checkMachineConfigure`; `src/farmbench/tools/registry/machinery-configure.ts` | source-verified |
| Out-of-service/grounded/laid-up parlor refused | registry-livestock (`MACHINE_OUT_OF_SERVICE`, enabling `repair_machine`) | source-verified |

## Notes

- Over-capacity is an explicit rejection with the stall count and an actionable tool, never silent milking of unbound cows.
- The herd is the target; cow IDs are filtered through `checkAnimalSaleAllowed` and dead cows are excluded.
- `checkMachineConfigure` treats the parlor as a self-propelled specialist with no headers; there is no implement-power mismatch to bind.
