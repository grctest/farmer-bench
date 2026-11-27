# Stage 3 — Intake

## Stage verdict

Partially functional. Store/move handlers enforce catalog class, capacity, unit conversion and moisture-spread rejection; no runtime replay of overflow recovery was executed (source-verified; runtime not re-probed).

## Scope

Verify `store_grain` and `manage_storage action=move`: catalog handling class, bushel/root units, destination capacity, transfer semantics, moisture-spread rejection, overflow recovery and duplicate/idempotent moves.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `store_grain`, `manage_storage` in `src/farmbench/tools/registry/storage.ts#storageToolEntries`. | source-verified |
| Provider schema / fallback / aliases | `quantity`, `unit`, `structureId`, `lotId` keys in fallback schemas. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | `storageToolEntries` store/move invokes; moisture rejection returns `BIN_MOISTURE_SPREAD` at `storage.ts:1222`. | source-verified |
| Engine mutation | `src/farmbench/engine/storage-logistics.ts#transferGrainLot` (:382) idempotent when lot already in destination, throws on unknown lot or insufficient capacity; `#rootQuantityCwt` (:73); `#binMixingDecision` (:571); `#storageCapacityAvailable`. | source-verified |
| Scheduler / Night caller | Intake is synchronous; no Night requirement. | source-verified |
| Persisted state / invariants | `state.inventory` lots with `storageStructureId`, integer quantities; `assertBinEntryState`, `assertStateInvariants`. | source-verified |
| Observation | `get_storage_status` capacity/prep view. | source-verified |
| Ledger / NAV / scoring | No cash on a pure transfer; `scoreFarmRun` reads inventory. | source-verified |

## Positive path

An agent stores a graded lot into a prepped bin of sufficient capacity; `binMixingDecision` accepts the moisture spread and `transferGrainLot` writes `storageStructureId` once.

## Negative / guard path

A moisture spread above 2 points returns `BIN_MOISTURE_SPREAD`; over-capacity transfer throws; re-issuing the same move is idempotent (no second mutation).

## Citations

`src/farmbench/tools/registry/storage.ts#storageToolEntries` (:1222); `src/farmbench/engine/storage-logistics.ts#transferGrainLot`, `#rootQuantityCwt`, `#binMixingDecision`, `#storageCapacityAvailable`.

## Stage findings

No stage-specific defect confirmed (source-verified). Earlier mixing/root-unit gaps are closed in current source.
