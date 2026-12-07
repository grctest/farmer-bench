# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that coherence holds, or is the memo never consulted?

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `get_grid_status`; session telemetry |
| Registration/availability | per field/session |
| Handler | `liveGridSummary`, `sessionSpatialTelemetry` |
| Engine mutation | none (evidence) |
| Scheduler/Night caller | between ticks |
| Persisted state/invariants | cache not persisted; quality is |
| Observation/alert | hits/misses/version/bumps, `fieldQDay`, `qDayByZone`, NAV |
| Ledger/NAV | `navCents` |
| Source symbol | `tools/registry/grid.ts:96-125`; `session-commit.ts:49-58` |
| Evidence class | source-verified; runtime **not re-probed** |

## Trace

The memo *is* consulted (grid tool reads `cachedZoneMean`) and its hits/misses/version/bumps are observable. But because every tick bumps the version, cross-tick reuse never happens; hits occur only on repeated reads within one phase. Coherence is nonetheless observable end-to-end through `fieldQDay`/`qDayByZone` and NAV. The exact 365-day behavior was not executed here.

Result: **functional and observable**; memo benefit limited (RC-3), year run not re-probed.
