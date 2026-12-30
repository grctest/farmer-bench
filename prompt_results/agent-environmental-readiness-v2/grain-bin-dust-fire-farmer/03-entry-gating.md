# 03 — Entry gating

## Scope

`binEntryAllowed`, `recordBinEntry`; are unsafe entries actually blocked and logged?

## Mechanics (source-verified)

- `src/farmbench/engine/drying.ts#binEntryAllowed` (line 1946) requires all of: oxygen ≥ 19.5,
  no crusted/bridged grain, a harness and a standby observer. It does **not** read the
  dust-fire score.
- `src/farmbench/engine/bin-entry.ts#resolveBinEntrySafety` derives oxygen (persisted probe or
  the 21% safe-air default), harness (owned harness lot or `fall_harness` PPE stock) and
  observer (employed, healthy, non-owner worker) from state; caller attestations are ignored.
- `src/farmbench/engine/bin-entry.ts#performBinEntry` (line 177) computes the risk, persists
  the entry atmosphere, records the entry via `recordBinEntry` and returns `ENTRY_DENIED`
  with a `BIN_ENTRY_DENIED` notice when the confined-space gate fails.
- Two public entry surfaces exist:
  - `manage_storage action=enter_bin` (`src/farmbench/tools/registry/storage.ts#enterBin`,
    line 1034) first calls `authorizeStorageEntry`
    (`src/farmbench/engine/infrastructure-assets.ts#authorizeStorageEntry`, line 2335), which
    adds the structure dust-load refusal (`>= 60`).
  - `bin_entry` (`src/farmbench/tools/registry/operations.ts`, line 727) goes straight to
    `performBinEntry` and does **not** call `authorizeStorageEntry`.
- `recordBinEntry` (`src/farmbench/engine/bin-entry.ts`, line 345) appends a bounded
  `binEntries` record (`allowed`, `reasons`, `dustFireRiskIndex`) and, only when allowed and
  risk > 60, applies the dust/fire loss (see [04-dust-fire-loss.md](04-dust-fire-loss.md)).

## Runtime probe

`probes/probe-entry-gating.seed1.ts` — output `probes/probe-entry-gating.seed1.out`.

1. **No PPE through `manage_storage enter_bin`** (22% / 30 °C, 12 wet hours, no harness or
   observer):
   - Result: `code: "HARNESS_ERROR"`, `data.message: "tool manage_storage returned
     unregistered result code STORAGE_ENTRY_REFUSED"`, `harness: true`.
   - No `binEntries` record, no `BIN_ENTRY_DENIED` notice; lot unchanged.
   - Root cause: `STORAGE_ENTRY_REFUSED_CODE` (`infrastructure-assets.ts`, line 2212) is not
     registered in `src/farmbench/tools/tool-codes.ts` (`TOOL_RESULT_CODES`), and the
     dispatcher (`src/farmbench/runner/dispatcher.ts`, line 1615) converts any unregistered
     code into a harness fault and rolls the state back. The refusal notice that
     `authorizeStorageEntry` built is therefore lost, and no `binEntries` row is written.
2. **No PPE through `bin_entry`** (same lot):
   - `code: "ENTRY_DENIED"`, reasons `["safety harness required", "standby observer required"]`,
     `recorded: true`, a `BIN_ENTRY_DENIED` notice and a `binEntries` row with
     `allowed: false`. The operations surface behaves correctly.
3. **Staffed, low risk** (buy `fall_harness` 12,000c, hire + `assign_bin_observer`, 12 wet
   hours, risk 44.16, dust load 48):
   - `manage_storage enter_bin` → `OK`, entry recorded (`allowed: true`), no loss, and the
     advisory `STORAGE_DUST_WARNING` notice is raised.
4. **Staffed, high risk, under the dust refusal** (24 wet hours, risk 88.32, dust load 48 —
   note `storageDustLoadPct` only adds +15 when wet hours are **>** 24):
   - `manage_storage enter_bin` → `OK`, loss applied (see stage 4).
5. **Dust-load refusal bypass** (48 wet hours, moisture 22% → dust load 63 ≥ 60):
   - `manage_storage enter_bin` → `HARNESS_ERROR` (unregistered code again).
   - `bin_entry` → `OK`, `allowed: true`, `dustFireRiskIndex: 100`, 60,000c loss booked and
     grade `smoke_damaged`. The "authoritative for every bin entry" dust gate in `enterBin` is
     not enforced on the operations tool.
6. **Oxygen gate**: a hand-authored persisted `oxygenPct: 18` yields
   `oxygenSource: "persisted_probe"` and the same harness-error refusal; no tool writes
   `binEntrySafety.oxygenPct`, so in real play oxygen is always the 21% default.

## Gaps for an AI agent

1. **The safe path reports a harness fault instead of a refusal** (critical). Fix:
   register `STORAGE_ENTRY_REFUSED` in `src/farmbench/tools/tool-codes.ts` (in
   `HANDLER_RESULT_CODES` / `TOOL_RESULT_CODES`), or map the authorization result to
   `PRECONDITION_FAILED` at the boundary; and call `recordBinEntry` with
   `allowed: false` + the reasons so the denial is logged for the `manage_storage` surface too.
2. **Dust-load gate bypass via `bin_entry`** (high). Fix: route `operations.bin_entry` through
   `authorizeStorageEntry` when the lot has `storageStructureId` (or call the shared
   `resolveBinEntrySafety` + dust check in a single helper used by both handlers).
3. **No oxygen writer** (medium). There is no tool that records a bin-atmosphere probe, so
   `oxygenPct < 19.5` is unreachable in a realistic run. Fix: add a priced probe action (or
   have `get_bin_safety_status` persist the measurement only when an explicit probe is called)
   that writes `binEntrySafety.oxygenPct`.
4. **`manage_storage` refusal does not record a bin entry**. `authorizeStorageEntry` builds an
   `STORAGE_ENTRY_REFUSED` notice but never calls `recordBinEntry`, so there is no
   `binEntries` audit row on the `manage_storage` surface (and in the live probe the notice is
   lost too when the dispatcher rejects the unregistered code). Fix: share a denial-recording
   helper that appends the `allowed: false` entry and the `BIN_ENTRY_DENIED` notice.

## Verdict for this stage

**Blocked.** The unsafe-entry block does work (both surfaces refuse), and the `bin_entry`
surface logs the denial correctly. But the primary `manage_storage enter_bin` surface turns
any refusal into a `HARNESS_ERROR` with no logged entry, the dust-load gate is bypassable
through `bin_entry`, and the oxygen gate has no writer.

