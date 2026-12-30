# 03 — Intake (`store_grain`, `manage_storage action=move`)

Persona step: move a harvest lot into the prepared bin, enforce capacity,
handling class, moisture spread, and keep the lot's persisted quality record
across a bin-to-bin move.

## Tools and schemas

| Field | `store_grain` | `manage_storage action=move` | Evidence |
|---|---|---|---|
| Registry symbol | `storage.ts#storageToolEntries` order 26 | `storage.ts` order 25 | source-verified |
| Domain/phase | `storage` / `M/A/E` | `storage` / `M/A/E` | source-verified |
| Required args | none at boundary (handler validates `lotId`, `structureId`) | none (`lotId`, `structureId`/`toStructureId`/`destinationStructureId`) | source-verified |
| Handler | inline `store_grain` invoke | `storage.ts#moveStorageLot` | source-verified |
| Engine mutation | `storageQualityAtBinEntry`, `storageCapacityAvailable`, `binMixingDecision`, `wetHoldingClockAtHarvest` | `transferGrainLot`, `clearCoStorageStamps`, `transferMixingGate`, root branch | source-verified |
| Observation | `get_storage_status`, `grainStorageView` | same | source-verified |

## Trace — `store_grain`

1. Lot and structure must exist → `VALIDATION_ERROR`.
2. Failed bin/silo asset → `STRUCTURE_FAILED` with
   `enablingTool: 'repair_infrastructure_asset'`.
3. Handling profile must resolve → `GRAIN_HANDLING_PROFILE_UNAVAILABLE`;
   only `grain`/`oilseed` profiles are accepted → `NON_GRAIN_STORAGE_PROFILE`.
4. Capacity unit must be `bu`; capacity must be a finite non-negative number;
   lot quantity must be positive.
5. **Capacity math** converts a pounds-denominated oilseed lot to bushels via
   `oilseedLbPerBushel` (sunflower 30 lb/bu) before comparing to
   `storageCapacityAvailable`. Overflow returns `UNSAFE_STORAGE` with
   `capacityShortfallBu` and `storageCapacityWorkOrderBlock('store_grain')`
   (`enablingTool: 'build_structure'`, `queued: false`).
6. **Idempotent re-store** — if the lot is already in that structure, returns
   `OK` with state untouched (completing a missing storage record only).
7. **Cross-bin re-store through `store_grain`** — reuses
   `transferMixingGate` and the same overflow check; clears co-storage stamps
   on both bins.
8. **Moisture-spread gate** — `binMixingDecision(lot.moisturePct,
   residentMoistures, undefined, incomingHandlingClass,
   residentHandlingClasses)` refuses `BIN_MOISTURE_SPREAD` (>2 pts) or
   `BIN_HANDLING_CLASS_MISMATCH`.
9. **Wet-holding clock** — `wetHoldingClockAtHarvest` stamps
   `wetHoldingHours`/`wetHoldingLimitHours` only above the catalog safe-storage
   maximum, continuing the harvest clock (never resetting `initialHours`).
10. **Persisted record** — `storageQualityAtBinEntry` fills missing
    `cropId`, `handlingClass`, `storedYearIndex`, `storedDay`, `storageLossPct`.

## Trace — `manage_storage action=move`

1. Resolves `structureId` / `toStructureId` / `destinationStructureId`.
2. Root weight lots go through `rootMoveResult` (cwt/t/short_ton), capacity
   checked in cwt.
3. A bushel bin accepts only `bu` lots or an oilseed weight lot
   (`isOilseedWeightLot`), else `VALIDATION_ERROR`.
4. Same-structure move is a no-op (`moved: false`).
5. `transferMixingGate` enforces the same moisture spread and handling-class
   rules as `store_grain`.
6. Overflow returns `UNSAFE_STORAGE` plus an actionable `overflowHaul` block
   (truckloads, distance, freight, ranked destinations) and
   `storageCapacityWorkOrderBlock('draw_grain')`.
7. `transferGrainLot` moves the lot, then `clearCoStorageStamps` clears mate
   risk indexes on both bins. A separated wet lot that carried
   `coStoredMateRiskIndexes` is charged
   `CO_STORAGE_ISOLATION_COST_CENTS` (500c) once per lot-day via
   `coStorageIsolationOnceKey`.

## Findings on this stage

- **F-02 (Critical, source-verified): the storage-assignment invariant rejects
  every pounds-denominated oilseed assignment.**
  `engine/state/invariants.ts#assertStorageAssignments` (via
  `assertStateInvariants`) enforces two rules that contradict the oilseed
  bridge:
  1. any lot with a wet-holding clock must have `lot.unit === 'bu'`; but
     harvest stamps a clock onto any wet grain/oilseed lot including a
     `unit === 'lb'` sunflower lot (`crop-completion-harvest.ts` →
     `withWetHoldingClockAtHarvest`), and the scheduler
     (`scheduler/index.ts`) and dispatcher call `assertStateInvariants` after
     every commit;
  2. `structure.capacityUnit !== lot.unit` throws — so `store_grain` (or
     `manage_storage action=move`) placing a `lb` oilseed lot in a `bu` bin
     produces state that fails the invariant, and `dispatcher.ts#invokeTool`
     rolls the whole call back as `VALIDATION_ERROR` / `INVARIANT_VIOLATION`.
  The direct-handler unit test
  (`tests/unit/entity-readiness/crops-sunflower.test.ts` "SF-01") bypasses the
  dispatcher and never runs the invariant, so it passes while the real
  dispatcher path fails.
- **F-05 (Medium, source-verified): `move` capacity math is unit-blind.**
  `moveStorageLot` compares `moveLot.quantity` (pounds for oilseed) against
  `availableBu` and sums `storedQuantityInStructure` (raw quantities, no
  test-weight conversion), unlike `store_grain`. A 60,000 lb sunflower lot
  therefore requires 60,000 bu of free capacity to move.

## Evidence matrix

| Check | `store_grain` | `move` | Evidence |
|---|---|---|---|
| Single registry entry | yes | yes | source-verified |
| Schema admits `lotId`/`structureId`/`toStructureId` | yes | yes | source-verified |
| Capacity gate | yes (bu-normalised) | yes (raw quantity — F-05) | source-verified |
| `UNSAFE_STORAGE` + enabling tool | `build_structure` | `build_structure` + `overflowHaul` | source-verified |
| Moisture-spread gate | yes (2 pts) | yes | source-verified |
| Handling-class gate | yes | yes | source-verified |
| Failed-asset gate | yes (`STRUCTURE_FAILED`) | root branch only | source-verified |
| Wet-holding clock | stamped | preserved | source-verified |
| Idempotent duplicate store/move | yes (no-op OK) | yes (`moved:false`) | source-verified |
| Persists `storageQuality` | yes | yes (fills gaps only) | source-verified |
| State invariant accepts result | **no for `lb` oilseed** (F-02) | **no for `lb` oilseed** (F-02) | source-verified |
| Co-storage stamps cleared on move | yes | yes | source-verified |
| Ledger effect | none | 500c once on isolation | source-verified |

## Gate verdict for this stage

| Gate | Verdict |
|---|---|
| Exposed | pass |
| Reachable | pass for `bu` grain; **broken at commit** for `lb` oilseed (F-02) |
| Executed | partial (F-02 rollback) |
| Effective | partial (F-05 capacity error) |
| Observable/recoverable | pass (coded refusals + enabling tools) |
| Settled/durable | fail for `lb` oilseed |
| Repeatable | pass for `bu` grain |

**Stage verdict: partially functional** (bushel grain intact; pounds oilseed
path broken by F-02/F-05).
