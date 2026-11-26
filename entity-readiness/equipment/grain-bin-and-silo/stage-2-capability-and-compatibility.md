# Stage 2 — Capability and compatibility

**Verdict: Partially functional.** Capacity checks and unit/structure matching are live and non-destructive, and a caller cannot name a structure the state does not own. Structure-type differentiation and failed-bin entry are incomplete: there is no acceptance gate tying a grain lot to a structure's suitability beyond `capacityUnit`, and `store_grain` ignores condition/failure.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `store_grain`, `manage_storage move`, `store_root_crop` registered once (`tools/registry/storage.ts:1014-1504`). |
| Reachable | Pass | `state.structures` always contains the bin; `structureId` resolved from state (`storage.ts:1058-1061`). |
| Executed | Pass | Capacity refusal returns `UNSAFE_STORAGE` with unchanged state (`storage.ts:1197-1209`, `:721-765`). |
| Effective | Partial | Overfill refused and integer bushels moved via `transferGrainLot`; no grain-vs-structure acceptance model beyond unit. |
| Observable + recoverable | Pass | `grainStorageView` free/used capacity and `storageCapacityAvailable` in refusal data. |
| Settled + durable | Pass | `storageStructureId` persisted on the lot; occupancy invariant checked each tick. |
| Repeatable + economical | Partial | Re-binning works; a failed bin still accepts grain. |

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| `storageCapacityAvailable` reads persisted 1000 bu and refuses overfill | source-verified | `engine/storage-logistics.ts#storageCapacityAvailable` :229-234; `tools/registry/storage.ts#store_grain` :1124-1131, :1197-1209 | Confirmed |
| A lot only enters a structure that accepts its grain and moisture | source-verified | `storage.ts#store_grain` :1073-1099 (profile + `bu` + `capacityUnit`); `:1221-1246` (mixing gate) | Partial: no explicit structure-grain compatibility table; moisture only gates spread |
| `binEntryAllowed` gates physical entry | source-verified | `engine/drying.ts#binEntryAllowed` :740-754; `engine/bin-entry.ts#performBinEntry` :75-84 | Confirmed but caller-attested (GB-07) |
| Bin and silo distinct in `StructureState`/`STRUCTURES` | source-verified | `engine/state/storage-state.ts#StructureState` :9-24; `engine/scenario.ts#STRUCTURES` :60-109 | Partial: hopper bin is a structure; `silo`/`grain_bin` are a *separate* infrastructure kind list (`infrastructure-assets.ts:41-54`) with no per-structure heating link |
| Caller cannot choose an unowned capacity or structure ID | source-verified | `storage.ts:1057-1061`, `:661-664` (`state.structures.find`) | Confirmed |
| A failed bin refuses or reprices incoming grain | source-verified | `storage.ts#store_grain` :1053-1324 (no condition/failed check); `market-system.ts:306-308` (global factor) | **Not implemented** |

## Full trace

- **Public tool/action + exact schema.** `manage_storage action=store/move` and `store_grain` use generated closed schemas (`tools/input-schema-fallbacks.json`: `lotId`, `structureId`, `toStructureId`, `destinationStructureId`, `action`). `manage_storage action=enter_bin` schema keys include `oxygenPct`, `crustedGrain`, `harnessUsed`, `standbyObserver`, `lotId`.
- **Registration/availability predicate.** `TOOL_REGISTRY` (`tools/registry.ts:380`), `providerVisibleTools` (`:520`), `exportToolSchemas` (`:586`), `availableToolsForState` (`:498`); phase `M/A/E` for all storage mutations.
- **Handler.** `store_grain` (`tools/registry/storage.ts:1053-1324`): validates lot/structure existence, `bu` unit, grain/oilseed handling profile, capacity, mixing spread, stamps wet-holding clock. `moveStorageLot` (`:647-790`) rehomes a lot with overflow haul plan. `rootMoveResult` (`:155-223`) enforces root weight units.
- **Engine mutation.** `transferGrainLot` (`engine/storage-logistics.ts#transferGrainLot` :373-401) rewrites `storageStructureId` only when destination capacity allows; `storageCapacityAvailable` (`:229`) computes free space; `storedQuantityInStructure` (`:237-246`) totals occupancy.
- **Scheduler/Night caller.** No work-order operation for `store_grain`/`fill_bin` — `engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` :16-39 contains `unload_grain`, `haul`, `construct` but no grain fill/draw; storage mutations are synchronous. Night shrink reads `storageStructureId` (`engine/market-system.ts:293-372`).
- **Persisted state + invariants.** `InventoryLotState.storageStructureId` (`engine/state/storage-state.ts:37`); `assertStorageAssignments` (`engine/state/invariants.ts:371-440`) checks structure existence, unit match, occupancy ≤ capacity and wet-clock completeness. No invariant checks failed-bin occupancy or moisture spread.
- **Observation/alert.** `grainStorageView` (`engine/observe-views.ts:282-330`) lists per-structure `used`/`free`/`condition`; refusal codes `UNSAFE_STORAGE`, `BIN_MOISTURE_SPREAD`, `INVALID_ROOT_STRUCTURE`, `NON_GRAIN_STORAGE_PROFILE`.
- **Ledger/NAV settlement.** No cash moves on store/move; stored lots contribute to NAV inventory (`engine/scoring.ts:452-462`) and structure condition to NAV (`scoring.ts:315-319`). Night shrink posts `storage`/`inventory` ledger pair (`engine/market-system.ts:384-405`).

## Findings

- **GB-01 (High)** — a failed `grain_bin`/`silo` asset raises spoilage on every stored lot, including lots in the hopper bin; a failed structure still accepts new grain.
- **GB-07 (Medium)** — physical entry safety is caller-attested.
- **GB-08 (Medium)** — no owner-hour/work-order binding for fill/draw.

Historical cross-check: the `BIN_MOISTURE_SPREAD` refusal and root-unit guards reported as closed in `agent-readiness-v6/bin-silo-steward-farmer/findings-and-fixes.md` are present in current source and are confirmed here as source-verified.
