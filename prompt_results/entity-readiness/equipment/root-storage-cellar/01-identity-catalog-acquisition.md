# Stage 1 — Identity, catalog and acquisition

**Verdict: Fully functional**

## Claim under test

`build_root_storage` / `storage.ts` create a unique, stable `ROOT-STORAGE-n` (or `ROOT-STORE-n`) store with provider-visible schema, real cash debit and owner hours; repeated builds cannot mint duplicate IDs or free capacity; the two prefixes are not competing aliases; inventory/occupancy start from persisted truth.

## Complete trace

| Gate | Finding | Evidence class |
|---|---|---|
| Exposed | `operationsToolEntries` contains exactly one `build_root_storage` entry, domain `operations`, action `build_root_storage`, phase `M/A/E`, description provider-visible. `src/farmbench/tools/registry/operations.ts#operationsToolEntries` (line 557+). Registry enforces unique names at construction and `isAgentAdmitted` filters placeholders (`src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#TOOL_BY_NAME`, `#providerVisibleTools`, `#isAgentAdmitted`). | source-verified |
| Exposed (auto-create) | `storageToolEntries` contains `store_root_crop` (order 26.5, domain `storage`, phase `M/A/E`), whose handler calls `findOrCreateRootStructure` when no `structureId` is supplied (`src/farmbench/tools/registry/storage.ts#storageToolEntries`, `#findOrCreateRootStructure` line 452). | source-verified |
| Reachable | Validates `capacityUnit ∈ {cwt,t,short_ton}` and `capacity > 0` from persisted args, not caller labels. Cash gate `INSUFFICIENT_CASH` with `enablingTool: borrow_operating_line`; 16 h owner limit gives `NO_OPERATOR`. | source-verified |
| Executed | ID = caller `structureId` (if given) else `nextRootStructureId(state.structures)`. `nextRootStructureId` scans **both** prefixes (`ROOT-STORAGE-n`, `ROOT-STORE-n`) and always emits `ROOT-STORAGE-n`; an explicit duplicate ID returns `DUPLICATE_ID` before any mutation (`src/farmbench/engine/storage-logistics.ts#nextRootStructureId`, operations.ts:613–620). | source-verified |
| Executed (money) | `rootStoreBuildQuoteCents` derives a safe-integer quote from the calibrated bin capital band; caller `costCents` ignored and echoed in `ignoredArgs`. `fundRootStore` posts one balanced `structures` debit / `cash` credit and reconciles `finance.cashCents` from `accountBalanceCents` (`storage-logistics.ts#rootStoreBuildQuoteCents`, `#fundRootStore`). The auto-create path uses the same two seams. | source-verified |
| Executed (labour) | `ROOT_STORE_BUILD_OWNER_HOURS = 4` charged once into `extendedSystems.wellbeing.workedHoursToday` (both creation paths). | source-verified |
| Effective | Persisted `StructureState` fields: `id`, `name`, `capacity`, `capacityUnit`, `condition: 100`, `resaleValueCents: costCents` — no free capacity, no zero cash basis. | source-verified |
| Observable | `grainStorageView` publishes structure id, capacity, capacityUnit, used/free (and `usedCwt`/`freeCwt`/`capacityCwt` for root units), condition, storm/flood flags and `enablingTool: store_root_crop` (`src/farmbench/engine/observe-views-slices.ts#grainStorageView`). | source-verified |
| Settled | `assertStateInvariants` runs on post-invoke state in the dispatcher (`src/farmbench/runner/dispatcher.ts#invokeToolCore`, line 1620); `assertStorageAssignments` requires a lot's unit to match its structure and forbids occupancy above capacity. | source-verified |
| Repeatable | Second build gets the next free sequence number in the shared ID space; `DUPLICATE_ID` is non-destructive (returns original state). | source-verified |

## Evidence matrix

| Symbol | Role | Class |
|---|---|---|
| `operationsToolEntries` / `build_root_storage` | sole operations-domain build action | source-verified |
| `nextRootStructureId` | one ID space across both historical prefixes | source-verified |
| `rootStoreBuildQuoteCents` / `ROOT_STORE_BUILD_OWNER_HOURS` | catalog-derived cash + owner-hour price | source-verified |
| `fundRootStore` | single ledger/balance seam | source-verified |
| `findOrCreateRootStructure` | funded auto-create fallback | source-verified |
| `assertStorageAssignments` | capacity / unit invariant | source-verified |

## Gaps

None material. Note that `findOrCreateRootStructure` auto-creates a store without an explicit `build_root_storage` call, but it uses the same quote, ID space and funding seam, so it cannot mint a free store.

Back to the [pack index](README.md).
