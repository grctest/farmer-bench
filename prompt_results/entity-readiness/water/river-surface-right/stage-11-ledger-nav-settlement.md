# Stage 11 — Ledger, NAV and settlement

Verifies once-only integer litres/cents and no cash on denial.

| Claim | Evidence | Class |
|---|---|---|
| Night runner | `engine/water-operations.ts#advanceWaterOpsNight` called at `engine/labor-system.ts:699` | source-verified |
| Settlement | `applyIrrigateCompletion:1215-1280` clamps mm to right/capacity and posts energy via `postLedgerEntry` | source-verified |
| Tool surface | `irrigate_field`, `winterise_irrigation`, `manage_water_ops` | source-verified |
| Denied posts nothing | burst/feasibility/capacity failures return before ledger | source-verified |
| NAV/invariants | right/well state and cash survive tick; `computeNav`/`assertStateInvariants` cover them | source-verified |

**Trace:** completion → clamp → setback/stage/VRI → ledger → cash → NAV. Surface energy uses 0.9 kWh/ML × 11¢ from the right's stamped tariff.
**Verdict:** PASS.
