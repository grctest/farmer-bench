# Stage 1 - Identity, catalog and acquisition

Verdict: **Fully functional** (source-verified).

## Claim under test

`grain_bin_hopper` resolves once as "Grain bin (hopper)" with 1,000 bu capacity, condition 70 and 800,000c resale; `grain_bin` and `silo` are distinct infrastructure assets due on days 160 and 210; capacity/condition/resale are persisted, not persona text; the three ids do not collapse; a structure can be built with a real cash debit; `storageToolEntries` exposes the bin; a second acquisition cannot mint an unpriced or duplicate-id structure.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Hopper structure | `src/farmbench/engine/scenario.ts` 136-144: `{id: grain_bin_hopper, name: Grain bin (hopper), capacity: 1000, capacityUnit: bu, condition: 70, resaleValueCents: 800000}` | source-verified |
| Distinct assets | `scenario.ts` 190-201 + 813-825: `grain_bin` and `silo` infrastructure assets, condition 70, repair basis 15% of registration cost, added through `addInfrastructureAsset` | source-verified |
| Due days | `src/farmbench/engine/infrastructure-service.ts#infrastructureDueDay` 47-76: `grain_bin` 160, `silo` 210 | source-verified |
| Structure state | `src/farmbench/engine/state/storage-state.ts#StructureState` 11-37 (capacity, condition, resale, optional prep and infrastructure link) | source-verified |
| Build path | `src/farmbench/tools/registry/structures.ts#build_structure` (order 46.7) 345+: `grain_bin_hopper` priced from `infrastructureRegistrationCostCents('grain_bin') * capacityBu / 1000`, `DUPLICATE_STRUCTURE`, `INSUFFICIENT_CASH`; `src/farmbench/engine/infrastructure-assets.ts#buildGrainBinStructure` 837-897 posts one cash/structures ledger entry and appends a full-condition structure linked to asset `grain-bin-hopper` | source-verified |
| Storage tools | `src/farmbench/tools/registry/storage.ts#storageToolEntries`: `manage_storage` (order 25) and `store_grain` (order 26) | source-verified |
| Catalog | `src/farmbench/catalog/grain-handling.ts#loadGrainHandlingCatalog` loads storage profiles; structures are state, not a catalog row | source-verified |

## Notes

- The opening bin cannot be rebuilt while it exists: `build_structure` returns `DUPLICATE_STRUCTURE` for the fixed id, which is the intended duplicate guard.
- The `silo` asset has no matching bushel structure; that is a capability gap recorded as GB-05 in stage 2, not an identity alias.
- Condition and resale are persisted fields, and the 800,000c resale is the opening anchor (see GB-03).
