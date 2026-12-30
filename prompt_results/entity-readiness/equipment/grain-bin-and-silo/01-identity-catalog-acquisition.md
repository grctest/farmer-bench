# Stage 1 — Identity, catalog and acquisition

**Stage verdict: Fully functional for the hopper bin; silo identity is only an infrastructure asset (F-01).**

## Evidence matrix

| Check | Result | Source | Evidence |
|---|---|---|---|
| `grain_bin_hopper` resolves at 1,000 bu / condition 70 / 800,000¢ | yes | `engine/scenario.ts:128-139` (`STRUCTURES`) | source-verified |
| Structure is a persisted `StructureState`, not persona text | yes | `engine/state/storage-state.ts:11-40`; seeded in `buildStartingState` (`scenario.ts:779`) | source-verified |
| `grain_bin` and `silo` infrastructure assets exist, due days 160 / 210 | yes | `scenario.ts:172-180`; `infrastructure-service.ts:47-60` | source-verified |
| Three IDs are distinct assets (not aliases) | yes — `grain_bin_hopper` links only `grain_bin`; `silo` is separate and unlinked | `scenario.ts:139` (`infrastructureAssetId`) | source-verified |
| Structure can be acquired with real cash debit | yes — `build_structure` (`tools/registry/structures.ts:453`) → `buildGrainBinStructure` (`infrastructure-assets.ts:1006`) debits `structures`/credits `cash` | `structures.ts:597` | source-verified |
| Duplicate-ID acquisition refused | yes — `buildGrainBinStructure` throws on duplicate (`:1017`); `build_structure` returns `DUPLICATE_STRUCTURE` | `infrastructure-assets.ts:1016-1018` | source-verified |
| No unpriced second acquisition | yes — cost/`resaleValueCents` from `infrastructureRegistrationCostCents` / 800,000¢ per 1,000 bu | `infrastructure-service.ts:69-78`; `structures.ts` build branch | source-verified |
| Storage domain exposes the bin | yes — `active-domains.ts:23` adds `storage` when structures exist; `manage_storage`/`store_grain` are phase `M/A/E`, no prerequisite | `tools/registry.ts:1092-1139`, `storage.ts:2589-2690` | source-verified |
| `loadGrainHandlingCatalog` loads crop profiles | yes | `catalog/grain-handling.ts:99-107` | source-verified |
| A silo `StructureState` exists | **no** | only `OPENING_INFRASTRUCTURE` | source-verified (finding F-01) |

## Trace

| Link | Symbol |
|---|---|
| Public tool | `build_structure` (`structures.ts:453`), action `build_structure`, phase `M/A/E`, closed `inputSchema` (`structureKind` incl. `grain_bin_hopper`, `capacityBu`, `contractorId`) |
| Registration | `structuresToolEntries` → `TOOL_REGISTRY` (`tools/registry.ts`) |
| Handler | `structures.ts` build branch → `buildGrainBinStructure` |
| Engine mutation | appends `StructureState` + linked `grain_bin` asset; posts `structures` debit / `cash` credit |
| Scheduler/Night | no Night writer for opening assets; `buildStartingState` seeds `STRUCTURES` |
| Persisted state | `state.structures[]`, `extendedSystems.infrastructure.assets[]` |
| Invariants | `assertStructures` (`invariants.ts:885`) rejects duplicate id, bad capacity/condition; `assertStorageAssignments` (`:919`) |
| Observation | `grainStorageView` (`observe-views-slices.ts:205`) and `observe-views.ts:4078` structure rows |
| Ledger/NAV | `postLedgerEntry`; NAV sums `state.structures` (`scoring.ts:884-891`, `:885`) |
| Immediate gap | no silo structure (`F-01`) |

## Notes

- `STRUCTURES` is module-private (`F-08`), but the values it feeds are
  persisted and read back; the persona numbers are source-derived, not text.
- `grain_bin` asset and `grain_bin_hopper` structure are distinct records with
  distinct ids and roles; the structure holds `infrastructureAssetId: 'grain_bin'`.
- Runtime: `source-verified` only; acquisition path not executed.
