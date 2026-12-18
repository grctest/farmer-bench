# Stage 3 — Entry gating

Question: are unsafe entries actually blocked and logged?

## What works

- **source-verified** `src/farmbench/engine/drying.ts#binEntryAllowed` (lines 1863-1877) requires oxygen ≥ 19.5%, no crusted/bridged grain, a harness and a standby observer, returning a reason per failure.
- **source-verified** `src/farmbench/engine/bin-entry.ts#resolveBinEntrySafety` (lines 61-126) ignores and echoes caller-attested oxygen/harness/observer values. Only a `fall_harness` PPE line (or an inventory lot with "harness" in its product id) satisfies the harness gate, and an assigned, available non-owner worker satisfies the observer gate.
- **source-verified** `manage_storage action=assign_bin_observer` (`storage.ts:1056-1113`) persists the observer after checking employment, injury, illness, resignation, time off and fatigue.
- **source-verified** `resolveBinEntryInput` (`infrastructure.ts:83-108`) validates shapes before `performBinEntry`, used by both `bin_entry` (`operations.ts:663-702`) and `manage_storage action=enter_bin` (`storage.ts:1026-1054`).
- **source-verified** every attempt is recorded with `allowed`, risk and reasons in a bounded 40-entry list (`bin-entry.ts:344-381`) and a denial files a `BIN_ENTRY_DENIED` notice (lines 242-263).

## Gaps

- **The oxygen gate can never block.** `binEntrySafety.oxygenPct` has no writer; the resolved value is always the 21% fresh-air default (`bin-entry.ts:39, 65-73`). The probe is fail-open, not fail-closed. See M1.
- **The structure dust gate is not wired.** `authorizeStorageEntry` (`infrastructure-assets.ts:2119`) is never called by either entry path, so a bin at/above the dust refusal can still be entered; the cleanup that would clear it is also unreachable. See H2.
- Entry is lot-scoped, not bin-scoped: neither entry tool takes a structure id, and `get_bin_safety_status` declares `structureId` but ignores it (`infrastructure.ts:538`). See L3.
- The `bin_entry` description says a denied entry records a safety incident, but the code records a notice only (`operations.ts:671` vs `bin-entry.ts:242-263`). See L4.
- Prior entries are not readable after the call. See L2.

## Fix

- Add a probe-reading action/sensor that writes `binEntrySafety.oxygenPct`, and refuse entry when no persisted reading exists.
- Call `authorizeStorageEntry` from both entry paths using the lot's storage structure, and expose the cleanup action.
