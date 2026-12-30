# Stage 2 — Capability and compatibility

**Stage verdict: Partially functional — capacity and handling-profile gates are live; the silo is not a storage target; the entry gate is live.**

## Evidence matrix

| Check | Result | Source | Evidence |
|---|---|---|---|
| `storageCapacityAvailable` reads persisted 1,000 bu and refuses overfill | yes — `storedQuantityInStructure` totals lots; overfill returns `UNSAFE_STORAGE` | `storage-logistics.ts:925`, `:933`; `registry/storage.ts:2903-2921` | source-verified |
| Occupancy invariants hold | yes — `assertStorageAssignments` rejects occupancy > capacity | `invariants.ts:1012-1025` | source-verified |
| A lot is only accepted by an accepting structure | yes — `capacityUnit !== 'bu'` → `VALIDATION_ERROR`; non grain/oilseed → `NON_GRAIN_STORAGE_PROFILE`; missing profile → `GRAIN_HANDLING_PROFILE_UNAVAILABLE` | `registry/storage.ts:2690-2760` | source-verified |
| Bin vs silo distinct in `StructureState` | grain bins distinct; **no silo** | `scenario.ts:113-162` | source-verified (F-01) |
| Silo heating not silently applied to a hopper bin | yes — heating is a per-lot predicate independent of structure | `market-system.ts:676-690` | source-verified |
| Caller cannot choose an unowned structure id/capacity | yes — structure resolved from `state.structures`; capacity read from state | `registry/storage.ts:2666-2680` | source-verified |
| `binEntryAllowed` gates physical entry | yes — called from `performBinEntry` and `authorizeStorageEntry` | `drying.ts:1946`; `bin-entry.ts:211`; `infrastructure-assets.ts:2335` | source-verified |
| Caller-forged safety inputs ignored | yes — `resolveBinEntrySafety` ignores `oxygenPct`/`harnessUsed`/`standbyObserver`/`crustedGrain`, echoes `ignoredArgs` | `bin-entry.ts:63-117` | source-verified |

## Trace

| Link | Symbol |
|---|---|
| Public tools | `store_grain` (`storage.ts:2661`), `manage_storage` (`:2593`) |
| Schema | `store_grain`: `lotId`/`lot_id`, `structureId`; `manage_storage`: action + lot/structure/air keys (`input-schema-fallbacks.json`) |
| Registration | `storageToolEntries` → `TOOL_REGISTRY` |
| Availability | phase `M/A/E`; domain `storage` requires structures present (`active-domains.ts:23,74-77`) |
| Handler | `store_grain` inline; `manage_storage` → `enterBin`/`aerateStorage`/`moveStorageLot` |
| Engine mutation | sets `storageStructureId`, `storageQuality` (`storedDay`/`handlingClass`), wet-hold clock; `grainTemperatureC`/`grainHumidityPct` on first entry |
| Night caller | `market-system.ts` shrink/heating pass; `advanceStoragePestsNight` via infrastructure night tail |
| Invariants | `assertStorageAssignments` (capacity, unit match, wet clock consistency) |
| Observation | `get_storage_status` (`observability.ts:247`), `grainStorageView` (capacity/free/prep/risk) |
| Ledger | `store_grain`/`move` are cash-neutral; entry fan/clean charges post `postLedgerEntry` |
| Gap | silo has no `StructureState` (F-01) |

## Notes

- The 1,000 bu capacity is persisted and enforced by both the tool and the
  invariant hub.
- Both `store_grain` and `manage_storage move` use `binMixingDecision` to refuse
  a handling-class mismatch and a >2 pt moisture spread (see stage 5/F-09).
