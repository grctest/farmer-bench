# Stage 5 - Bin entry (two public paths)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `bin_entry` (`src/farmbench/tools/registry/operations.ts:634`) and `manage_storage action=enter_bin` (`src/farmbench/tools/registry/storage.ts:2369`). |
| Reachable | pass | Both resolve input through `resolveBinEntryInput` and validate the lot before entry. |
| Executed | pass | Both call `src/farmbench/engine/bin-entry.ts#performBinEntry`, so oxygen, crusting, harness and standby-observer gates are identical. |
| Effective | pass | `binEntryAllowed` decides the gate; a denied entry files `NOTICE-BIN-ENTRY-DENIED-<year>-<day>` with reasons and posts no incident cost; an allowed entry persists measured atmosphere and dust/fire risk through `recordBinEntry`. |
| Observable / recoverable | pass | Denial notice names `manage_storage` as the enabling tool; `get_bin_safety_status` reads the records. |
| Settled / durable | pass | `assertBinEntryState` validates unique ids and bounds; records persist across ticks. |
| Repeatable / economical | pass | Both paths are idempotent per lot/day record shape. |

## Trace

- Tools: `bin_entry {lotId, oxygenPct?, harnessUsed?, standbyObserver?}`; `manage_storage {action:'enter_bin', ...}`.
- Registration: `operationsToolEntries`, `storageToolEntries`.
- Handler: `performBinEntry` in both.
- Engine mutation: lot atmosphere fields, bin-entry records, notices.
- Night caller: storage heating reads the persisted atmosphere.
- Persisted state/invariants: `src/farmbench/engine/bin-entry.ts#assertBinEntryState`.
- Observation/alert: denial notice + `get_bin_safety_status`.
- Ledger/NAV: no charge on denial; incident cost only on an unsafe allowed entry path.
- Exact symbols: `performBinEntry`, `recordBinEntry`, `binEntryAllowed`, `assertBinEntryState`, `resolveBinEntryInput`.

## Notes

The dual-handler parity concern from the prompt is resolved in current source: both public paths funnel into one engine function. No defect found.
