# Stage 11 — Ledger, NAV and settlement

Verifies once-only integer litres/cents posting and no cash on denial.

| Claim | Evidence | Class |
|---|---|---|
| Night runner | `engine/water-operations.ts#advanceWaterOpsNight` called at `engine/labor-system.ts:699` | source-verified |
| Completion settlement | `engine/water-rights.ts#applyIrrigateCompletion:1215-1280` clamps mm to right/capacity, posts energy via `postLedgerEntry` | source-verified |
| Right/tool surface | `irrigate_field`, `winterise_irrigation`, `manage_water_ops` (`tools/registry/water.ts`, `tools/registry/water-operations.ts`) | source-verified |
| Denied posts nothing | burst/feasibility/capacity failures return before ledger (`:1094-1109`, `:1171`) | source-verified |
| NAV/invariants | right/well state and `finance.cashCents` survive tick; `computeNav`/`assertStateInvariants` cover them | source-verified |

**Trace:** order completion → clamp → setback/stage/VRI → ledger → cash → NAV. Winterisation cost 6,000¢, frost 18,000¢, burst repair 65,000¢ post from published constants.
**Verdict:** PASS.
