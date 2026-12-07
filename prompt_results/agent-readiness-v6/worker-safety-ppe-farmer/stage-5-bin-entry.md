# Stage 5 — Bin entry

Goal: compare `bin_entry` with `manage_storage action=enter_bin`; verify lot validation,
oxygen/crust/harness/observer gates, denied-entry incident records, dust/fire loss,
invariant safety and parity between both public handlers.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | both public handlers share `performBinEntry` (`src/farmbench/engine/bin-entry.ts:172`) |
| Reachable | Pass | named lot + standby observer assignment |
| Executed | Pass (source) | `assertBinEntryInput` validates both paths before `performBinEntry` (`lat.md/environmental-systems.md#Worker safety`) |
| Effective | Pass (source) | `resolveBinEntrySafety` ignores and echoes caller oxygen/harness/observer (`bin-entry.ts:51-78`) |
| Observable | Pass | denial reasons and `get_bin_safety_status` |
| Settled/durable | Pass (source) | `recordBinEntry` stores permits/incidents, cap 40; `assertBinEntryState` |
| Repeatable | Pass | state-derived gates |

## Trace

- **Tool/schema:** `bin_entry` (lot id) and `manage_storage action=enter_bin`.
- **Handler:** operations/storage registries -> `performBinEntry`.
- **Engine mutation:** `recordBinEntry`, dust-fire loss above threshold 60 (10% lot value,
  2% bushels, `smoke_damaged`), denied-entry incident via `recordSafetyIncident`.
- **Scheduler/Night caller:** none required.
- **Persisted state/invariants:** permits, incidents, smoke damage; `assertBinEntryState`.
- **Observation/alert:** `get_bin_safety_status` per-lot denial reasons.
- **Ledger/NAV:** loss applied to lot value/quantity.
- **Source symbols:** `performBinEntry`, `recordBinEntry`, `resolveBinEntrySafety`,
  `binDustFireRisk`.
- **Evidence class:** source-verified.

Both handlers converge on one consequence-bearing path, and a forged attestation cannot
open a bin. `fall_harness` is the only PPE SKU that satisfies the harness gate.

Verdict: **fully functional (source)**. Runtime: not re-probed.
