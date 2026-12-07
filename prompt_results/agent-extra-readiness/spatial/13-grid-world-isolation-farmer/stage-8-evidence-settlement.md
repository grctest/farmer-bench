# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that isolation holds, or is it only asserted in tests?

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `get_grid_status`; operator telemetry |
| Registration/availability | per field, per session |
| Handler | `liveGridSummary`, `sessionSpatialTelemetry` |
| Engine mutation | none (evidence read) |
| Scheduler/Night caller | evidence gathered between ticks |
| Persisted state/invariants | grid records persisted per phase commit (`snapshotSessionGrid`) |
| Observation/alert | cache scope/version/bumps, checksum, liveChecksum, restored/resumed checksums on replay |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/tools/registry/grid.ts#liveGridSummary` (line 48), `src/farmbench/runner/session-commit.ts#sessionSpatialTelemetry` (line 49), `src/farmbench/cli/commands/replay.ts:371-377` |
| Evidence class | source-verified; runtime **not re-probed** |

## Trace

During a run the agent can read per-session cache scope/version/bumps and two checksums; the operator telemetry enumerates all live scopes so cross-session leakage would be visible as a shared scope or a divergent checksum. On replay, `run_replay` reports `restoredFields`, `checksum`, `resumedChecksum` and `resumedMatches`, giving an observable equality check between the persisted world and a fresh session. Committed tests assert two-world independence directly. The exact 365-day isolation outflow was not executed in this audit (no runtime permitted); evidence is code-path plus committed tests.

Result: **functional and observable**; year-long runtime evidence not re-probed.
