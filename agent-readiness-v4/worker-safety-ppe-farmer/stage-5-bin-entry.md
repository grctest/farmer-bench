# Stage 5 — Bin entry (v4)

## Intended behavior

`prompts/46` §3.5 requires confined-space gates, denied entries, dust/fire readouts, and permits/incidents — without a mistyped lot id ending the run.

## Current state

**Works — the v3 critical crash is FIXED.** `src/farmbench/tools/registry/operations.ts:481-485` resolves the lot and returns `UNKNOWN_LOT` before writing anything; `src/farmbench/engine/bin-entry.ts#recordBinEntry:183-188` defensively returns state unchanged for an unknown lot or non-finite risk. `binEntryAllowed` gates oxygen/crusting/harness/observer, `binDustFireRisk` prices the readout, and denied entries record a `SAFETY_INCIDENT` and `binEntries` record (`operations.ts:475-520`). Probe: bogus `lotId` returned `UNKNOWN_LOT` and the following `advance_one_day` succeeded (v3 threw `TypeError`).

**Works — WSP-5 FIXED.** `manage_storage action=enter_bin` now routes through `performBinEntry` (`src/farmbench/tools/registry/storage.ts:383-389`; `src/farmbench/engine/bin-entry.ts:62-`), the same choke with entry/incident/exposure side effects; the old notice-only path is gone.

## Fix

None; keep regressions that both bin-entry tools reject unknown lots and that the next phase advances cleanly.

## Verdict

Bin entry is now both safe and coherent — the season-ending defect is closed and the two paths agree.
