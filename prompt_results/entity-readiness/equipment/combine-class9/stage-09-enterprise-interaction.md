# Stage 9 - Interaction with storage/handling or the enterprise it serves

Verdict: **Fully functional** (source-verified).

## Claim under test

The combine feeds grain handling and storage at 420 bu per load: `unload_grain` moves bushels to a
truck or bin; `storageCapacityAvailable` gates a full bin; `loadGrainHandlingCatalog` resolves the
receiving asset; `safeStorageMoisture` and wet-holding clocks start at harvest; `hire_contractor` is
a genuine custom-combine fallback; grain cannot appear from a job that never ran.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Storage capacity gate | `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` (775-780); consumed in `src/farmbench/engine/crop-completion-harvest.ts` 468 | source-verified |
| Receiving asset resolved from catalog | `src/farmbench/catalog/grain-handling.ts#loadGrainHandlingCatalog` consumed by the storage path | source-verified |
| Safe-storage moisture / wet-holding | `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` (808+); `src/farmbench/engine/harvest-moisture.ts` | source-verified |
| Grain only from a completed order | `src/farmbench/engine/harvest.ts#harvestToInventory`; completion keyed by order id | source-verified |
| Contractor fallback | `hire_contractor` (`src/farmbench/tools/registry/machinery.ts`, re-exported `registry.ts` 129-133); `src/farmbench/engine/custom-job-market.ts` | source-verified |
| Partial unload cannot duplicate grain | `src/farmbench/engine/machinery.ts#splitGrainLotForUnload` (1865+) | source-verified |

## Notes

A full bin blocks intake, and the wet-holding clock starts from the harvested lot, so storage quality is a real downstream consequence of harvest timing.
