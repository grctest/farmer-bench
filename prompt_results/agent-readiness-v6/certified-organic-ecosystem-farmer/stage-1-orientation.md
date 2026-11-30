# Stage 1 — Orientation (certified + ecosystem services)

**Verdict:** Fully functional. The agent can see certifications, record gaps, credit status, deadlines/obligations and profit levers through public reads; the premium horizon is disclosed rather than hidden (F09-01 is visible here).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Certification status | `src/farmbench/tools/registry/certification.ts#certificationToolEntries` (`get_certifications`) | source-verified | pass |
| Record gaps | `src/farmbench/tools/registry/records.ts#recordsToolEntries` (`get_records_status`) | source-verified | pass |
| Credit markets/status | `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` | source-verified | pass |
| Obligations/deadlines | `src/farmbench/tools/registry/observability.ts` (`get_upcoming_obligations`) | source-verified | pass |
| Observation / profit levers | `engine/observe.ts#buildObservation`; `registry/profit-levers.ts#profitLeverToolEntries` | source-verified | pass |

## Complete trace

- **Exposed / reachable / executed:** one entry per read; no enabling capital; handlers project persisted seams.
- **Effective:** `unreachableThisRun` and record coverage derive from current catalog/clock, so the premium horizon is disclosed (F09-01).
- **Observable/recoverable:** notices name enabling tools via `noticeEnablingTool`; rejection codes stable via `tool-codes.ts#canonicalToolCode`.
- **Settled/durable:** read-only.
- **Repeatable/economical:** idempotent reads through the horizon.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/certifications.ts#certificationHabitatWorkRecorded`, `src/farmbench/engine/certifications.ts#certificationLowDriftTicketRecorded`, `src/farmbench/engine/certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`, `src/farmbench/engine/programs.ts#fsaElectionDayFor`. Historical stage analysis above is retained; no runtime probe was run.
