# Stage 3 - Entry gating: are unsafe entries actually blocked and logged?

## What works (source-verified)

- `binEntryAllowed` requires oxygen >= 19.5%, no crusted/bridged grain, a safety harness and a
  standby observer, and returns named reasons
  (`src/farmbench/engine/drying.ts#binEntryAllowed`).
- Both entry tools funnel through `performBinEntry`: `bin_entry` (operations, order 59.8) and
  `manage_storage action=enter_bin`
  (`src/farmbench/tools/registry/operations.ts`, `src/farmbench/tools/registry/storage.ts`).
- Caller attestations are ignored and echoed: `oxygenPct`, `harnessUsed`, `standbyObserver`,
  `crustedGrain` appear in `ignoredArgs`, and a malformed attestation is refused before any record
  (`src/farmbench/tools/registry/infrastructure.ts#resolveBinEntryInput`,
  `src/farmbench/engine/bin-entry.ts#resolveBinEntrySafety`). Crusting is derived from the lot's
  persisted wet-holding limit, not from the caller.
- A denied entry is recorded as a `BinEntryState` with `allowed: false` and reasons, plus a
  `BIN_ENTRY_DENIED` notice naming `manage_storage`
  (`src/farmbench/engine/bin-entry.ts#recordBinEntry`).

## What is broken or missing

- **The oxygen gate can never fail.** `binEntrySafety.oxygenPct` has no tool writer (only
  `standbyObserverId` is written, by `manage_storage action=assign_bin_observer`); the resolver
  falls back to `BIN_ENTRY_SAFE_OXYGEN_PCT = 21`, so the oxygen condition is always satisfied.
  `harnessLotId` also has no writer (the harness check falls back to PPE stock or a name match).
- **The tool description overpromises.** `bin_entry` says "a denied entry records a safety
  incident", but `performBinEntry` explicitly files a denial notice instead of booking the
  incident cost.
- The harness check accepts any inventory product whose id matches `/harness/i`, which is looser
  than the documented `fall_harness` PPE authority.

## How to fix

1. Add a persisted oxygen-probe action (or remove the probe seam and document the fresh-air
   assumption); validate the reading in the same way as other state-derived inputs.
2. Align the description with the notice-only behavior, or book the incident the description
   promises.
3. Restrict the harness match to the `fall_harness` SKU (or the persisted harness lot id).
