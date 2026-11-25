# Stage 3 — Entry gating

**Question:** are unsafe entries actually blocked and logged (`binEntryAllowed`, `recordBinEntry`)?

## What works

- `binEntryAllowed` (`src/farmbench/engine/drying.ts`, imported at `bin-entry.ts:5`) enforces the confined-space gate from `oxygenPct`, `crustedGrain`, `harnessUsed`, `standbyObserver` (`bin-entry.ts:76-84`).
- **Both entry paths are now consequence-bearing.** The dedicated `bin_entry` tool (`src/farmbench/tools/registry/operations.ts:457-529`) computes risk, calls `binEntryAllowed`, records allowed and denied entries and posts a safety incident on denial. `manage_storage action=enter_bin` (`src/farmbench/tools/registry/storage.ts:382-388`) now delegates to `performBinEntry` (`bin-entry.ts:62-121`), which runs the same gate, computes risk with lot/air data and calls `recordBinEntry`. The prior audit's consequence-free bypass is closed.
- `recordBinEntry` appends a bounded record with unique per-day ids (`bin-entry.ts:187-208`, `MAX_BIN_ENTRIES = 40`) and is invariant-checked (`assertBinEntryState:263-293`). The `bin_entry` tool is provider-visible and schema-exposed.

## What is broken / missing for an agent

- The two paths still have separate implementations: `operations.ts` calls `binEntryAllowed`/`binDustFireRisk`/`recordBinEntry` directly with `binDustFireRisk(lot, grainTemperatureC)` (RH defaults to 50), while `storage.ts` uses `performBinEntry` with air humidity/lot temperature. The same entry can score differently depending on the tool chosen — a drift hazard (F-51-06).
- Denied entries are recorded but the dispatcher-level `OWNER_CAPABILITY_BLOCKED` choke and `resolveOwnerExposure` can still double-count owner exposure (the prior audit's F-08), so the recorded hazard is not a clean single source.

## How to fix

Make the `bin_entry` tool in `operations.ts` delegate to `performBinEntry` as well (one handler, one scoring path), and make the dispatcher choke the single owner-exposure writer with one id scheme.

**Docs:** `lat.md/environmental-systems.md#Worker safety`, `lat.md/tool-domains.md#Work-order tools`.
