# Verification — The grain-bin-and-silo manager

## What was verified

Every material claim in this pack is labelled with one evidence class: **source-verified** (read from current `src/`), **committed-artifact** (a checked-in catalog/schema artifact), **runtime-probed** (an executed run), or **historical** (an earlier audit or prompt note). This is a source-only audit: no `bun test`, no check chain, no live model provider and no fixed-seed dispatcher probe were run. **Runtime behavior was not re-probed**; no dispatcher path is claimed to succeed and no seed is claimed profitable.

## Persona recorded (analysis lens only)

- Seed: `gb-audit-2026` (recorded, never dispatched).
- Ruleset: `standard`.
- Opening scenario: default `createOpeningState` in `src/farmbench/engine/scenario.ts` — `grain_bin_hopper` (1000 bu, condition 70, 800,000c at condition 70) + `grain_bin` (due 160) and `silo` (due 210) infrastructure assets, both condition 70.
- Horizon: 365 days / 4 phases (`src/farmbench/engine/tick.ts:26`); second-year boundary reasoned from persisted year-index arithmetic.

## Corpus inspected

Per prompt §1: non-test Markdown directly under `lat.md/` was surveyed, with focused reads of `crop-operations.md#Hauling and storage` (lines 27-56), `land-water.md#Farm utilities` (lines 75-95), plus `catalog.md`, `catalog-loaders.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `scheduler.md`, `machinery-labor.md`, `marketing-channels.md`, `finance.md`, `weather.md`, `crops.md`, `scoring.md`, `invariants.md`, `state-seams.md` via targeted search. Root `README.md` and `CHANGELOG.md` were read; no `plans/` or `deferred/` was used to establish status. `lat.md/tests/**` and `lat.md/.cache/**` were excluded.

## Source inspected (primary evidence)

- `src/farmbench/catalog/grain-handling.ts#loadGrainHandlingCatalog:88-94`, `#parseGrainHandlingCatalog:97-122`; `catalog/data/grain-handling/receiving.json`.
- `src/farmbench/engine/scenario.ts#STRUCTURES:113-162`, `#OPENING_INFRASTRUCTURE:190-196`, `#createOpeningState:785-787, 818-831`.
- `src/farmbench/engine/state/storage-state.ts#StructureState:11-37`, `#InventoryLotState:40-206`.
- `src/farmbench/engine/storage-logistics.ts` — prep constants `:338-350`, multipliers `:641-743`, capacity `:762-779`, wet clocks `:796-846`, decay `:992-1015`, heating `:1018-1140`, mixing `:1153-1310`, air overrides `:121-129, 282-316`.
- `src/farmbench/engine/infrastructure-assets.ts` — kinds `:162-179`, asset creation `:769`, bin build `:844-905`, failure factor `:1188, 1203-1231`, storm `:1307-1400`, flood `:1670-1759`, Night `:3180-3237`.
- `src/farmbench/engine/infrastructure-service.ts#INSPECTION_DUE_DAY:41-55`, `#infrastructureOverdueDays:87-99`, `#infrastructureRegistrationCostCents:69-78`.
- `src/farmbench/engine/drying.ts` — safe moisture `:409-416`, aeration `:1191-1228`, mycotoxin `:1236-1238, 1330-1374`, grade gate `:1382-1473`, entry gate `:1863-1877`, drying ceiling `:1893`.
- `src/farmbench/engine/bin-entry.ts#performBinEntry:176-292`, `#resolveBinEntrySafety:61-126`, `#binSafetyStatus:294-341`, `#recordBinEntry:344-441`.
- `src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays:2838-2864`, `#advanceStoredCropQuality:1264+`.
- `src/farmbench/engine/market-system.ts#createMarketSystem` storage Night pass `:500-769`, grade aging `:235-262`, provisional temp `:1001`.
- `src/farmbench/tools/registry/storage.ts#storageToolEntries:2344-2406`, `#prepBin:822-987`, `#binPrepStatus:989-1024`, `#enterBin:1026-1054`, `#aerateStorage:1705-1749`, `#moveStorageLot:1868-2096`, `#store_grain:2416-2786`, `#storageCapacityWorkOrderBlock:130-143`.
- `src/farmbench/tools/registry/machinery-repair.ts#repair_structure:500-619`, `#repairStructureToolEntries:736-744`; `tools/registry/machinery.ts:117, 634, 1608`.
- `src/farmbench/tools/registry/structures.ts#structureSaleGrossCents:176-183`, `#sell_structure:191-306`, `#build_structure:445-509`; `tools/registry/infrastructure.ts:135-947`; `tools/registry/observability.ts#get_storage_status:237-389`.
- `src/farmbench/engine/machinery.ts#assetFullConditionValueCents:492-498`, `#resaleValueAtCondition:506-518`, `#applyStructureConditionWrite:540-552`, `#auctionRealisedGrossCents:1954-2010`, `#auctionSettlement:2106-2125`.
- `src/farmbench/engine/observe.ts`, `observe-views-slices.ts:110-253`, `observe-views-slices.ts#StorageObservation:1863-1922`.
- `src/farmbench/engine/tick.ts:83-120`, `ledger.ts`, `scoring.ts:771-811, 842-858`, `state/invariants.ts#assertStorageAssignments:809-901`, `runner/dispatcher.ts:1620`, `tools/registry.ts#TOOL_REGISTRY:844-917`, `#providerVisibleTools:962-969`, `#availableToolsForState:1054-1088`.
- `src/farmbench/tools/input-schema-fallbacks.ts:185-187`, `tools/input-schema-fallbacks.json` (`repair_structure` row).

## Probes

None. No fixed-seed dispatcher probe was authorized; no test command was run. All dynamic-path claims are marked **not re-probed**.

## Evidence classes used

| Class | Used for |
|---|---|
| source-verified | registry entries, handlers, engine mutations, Night callers, constants, schemas, invariants, due-day arithmetic |
| committed-artifact | checked-in catalog JSON and tool-schema fallback artifacts |
| runtime-probed | nothing in this pack |
| historical | earlier audit IDs cited by the prompt notes (`lat.md` / prior report folder as leads only) |

## Limits

Source inspection proves registration, wiring, arithmetic and invariant coverage; it cannot prove that a seeded 365-day dispatcher path succeeds, that a guard is hit on a particular seed, or that storage is profitable. Due-day/freshness arithmetic proves reachability within a 365-day horizon, not runtime outcome. The prior report in this folder was overwritten; its IDs were retained only where the prompt notes mark them resolved.

Back to the [index](README.md).
