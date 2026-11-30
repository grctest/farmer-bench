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

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/safety.ts#SAFETY_INCIDENT_COST_CENTS`. Historical stage analysis above is retained; no runtime probe was run.
