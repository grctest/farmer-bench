# Stage 3 — Entry gating

Question: are unsafe entries actually blocked and logged?

## What works

- **source-verified** `src/farmbench/engine/drying.ts#binEntryAllowed(oxygenPct, crustedGrain,
  harnessUsed, standbyObserver)` requires oxygen ≥ 19.5%, no crusted/bridged grain, a harness
  and a standby observer, returning the reasons for each failure.
- **source-verified** `src/farmbench/engine/bin-entry.ts#resolveBinEntrySafety` ignores and
  echoes caller-attested oxygen/harness/observer values, so a forged attestation cannot open
  a bin; only the `fall_harness` PPE SKU satisfies the harness gate, and an available
  non-owner worker must be named through `manage_storage action=assign_bin_observer`.
- **source-verified** `src/farmbench/tools/registry/infrastructure.ts#resolveBinEntryInput`
  validates both `bin_entry` and `manage_storage action=enter_bin` before
  `performBinEntry`, and `recordBinEntry` persists allowed/blocked entries with reasons in a
  bounded list.

## Gaps

- The oxygen reading comes from a persisted probe value with a 21% default when absent; the
  prompt notes the probe has no writer, so the oxygen gate always sees 21% and never blocks.
- The dust-fire loss is applied by the same entry call when allowed and risky, so a
  successful entry is the only way to trigger it.

## Fix

- Wire a probe-writer (sensor install / manual reading action) into the persisted oxygen field, and refuse entry when no probe reading exists rather than defaulting to safe 21%.
