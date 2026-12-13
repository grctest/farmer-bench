# Stage 9 - Interaction with storage/handling or the enterprise it serves

Verdict: **Fully functional** (source-verified).

## Claim under test

The combine feeds grain handling and storage: `unload_grain` moves bushels to a truck or bin;
`storageCapacityAvailable` gates a full bin; `loadGrainHandlingCatalog` resolves the receiving
asset; `safeStorageMoisture` and wet-holding clocks start at harvest; `hire_contractor` is a
genuine custom-combine fallback; grain cannot appear from a combine job that never ran.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Storage capacity gate | `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` (775-780); consumed in `src/farmbench/engine/crop-completion-harvest.ts` 468 | source-verified |
| Receiving asset resolved from catalog | `src/farmbench/engine/storage-logistics.ts` (`loadGrainHandlingCatalog` consumer) | source-verified |
| Safe-storage moisture and wet-holding clocks | `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` (808+) and the harvest moisture path `src/farmbench/engine/harvest-moisture.ts` | source-verified |
| Grain only from a completed order | `src/farmbench/engine/harvest.ts#harvestToInventory`; completion keyed by the order id; no progress -> no lot | source-verified |
| Contractor fallback | `hire_contractor` (`src/farmbench/tools/registry/machinery.ts`, re-exported `registry.ts` 129-133); `src/farmbench/engine/custom-job-market.ts` | source-verified |
| Unload split cannot duplicate grain | `src/farmbench/engine/machinery.ts#splitGrainLotForUnload` (1865+) | source-verified |

## Notes

A full bin blocks intake through `storageCapacityAvailable`, and the wet-holding clock starts from the harvested lot, so storage quality is a real downstream consequence of harvest timing.
