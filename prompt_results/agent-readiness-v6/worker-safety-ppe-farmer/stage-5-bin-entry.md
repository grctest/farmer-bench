# Stage 5 — Bin entry — worker-safety and PPE farmer

**Stage verdict: Fully functional by source.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Public tool / action | Registration | Handler → engine mutation | Invariants | Observation / recovery | Evidence class |
|---|---|---|---|---|---|
| `bin_entry` | `tools/registry/operations.ts` | `engine/bin-entry.ts#performBinEntry` | `assertBinEntryState` | `get_bin_safety_status` | source-verified |
| `manage_storage action=enter_bin` | `tools/registry/storage.ts:549` | same `performBinEntry` | same | same | source-verified |

## Complete trace

Both public handlers route to the same authoritative `performBinEntry`/`recordBinEntry`, so lot validation, oxygen/crust/harness/observer gates, denied-entry incident records, dust/fire loss, owner exposure and invariant safety have full parity. No stage-5 finding is open.

No findings raised in this stage. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
