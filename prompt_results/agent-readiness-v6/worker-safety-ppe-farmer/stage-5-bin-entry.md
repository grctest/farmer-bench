# Stage 5 — Bin entry

## Stage verdict

Partially functional. Both public bin-entry paths share one choke that validates lots and enforces oxygen/crust/harness/observer gates; no runtime replay of a denied entry was executed (source-verified; runtime not re-probed).

## Scope

Compare `bin_entry` with `manage_storage action=enter_bin`: lot validation, oxygen/crust/harness/observer gates, denied-entry incident records, dust/fire loss, owner exposure, invariant safety and parity between both public handlers.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `bin_entry` in `src/farmbench/tools/registry/operations.ts#operationsToolEntries`; `manage_storage action=enter_bin` in `src/farmbench/tools/registry/storage.ts#storageToolEntries` (:382, :812). | source-verified |
| Provider schema / fallback / aliases | `lotId`/`lot_id`, oxygen/harness/observer keys. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`; unknown `lotId` -> `UNKNOWN_LOT` before write. | source-verified |
| Handler | Both tools call `src/farmbench/engine/bin-entry.ts#performBinEntry` / `#recordBinEntry`. | source-verified |
| Engine mutation | `binEntryAllowed` in `src/farmbench/engine/drying.ts`; `recordBinEntry` writes the care/entry record; `ownerExposureHazard`. | source-verified |
| Scheduler / Night caller | Owner exposure consumed in Night wellbeing pass. | source-verified |
| Persisted state / invariants | Entry records with unique ids; `assertBinEntryState`, `assertStateInvariants`. | source-verified |
| Observation | `get_bin_safety_status`, `BIN_DUST_FIRE_LOSS` enabling tool. | source-verified |
| Ledger / NAV / scoring | Dust/fire loss via `postLedgerEntry`; `scoreFarmRun`. | source-verified |

## Positive path

An agent with a valid lot, harness and observer enters a bin; a record is written once and exposure accrues.

## Negative / guard path

An unknown lot is rejected before any write; denied entry records an incident without corrupting state. The v3 crash is closed in current source.

## Citations

`src/farmbench/tools/registry/operations.ts#operationsToolEntries`; `src/farmbench/tools/registry/storage.ts#storageToolEntries` (:382); `src/farmbench/engine/bin-entry.ts#performBinEntry`, `#recordBinEntry`, `#assertBinEntryState`; `src/farmbench/engine/drying.ts#binEntryAllowed`.

## Stage findings

No stage-specific defect confirmed (source-verified).
