# Stage — Observation and alerts — CRP-ready strip 35 — Fully functional

Audited against current `src/` for entity `crp_ready_strip_35`. Evidence classes: SV=source-verified, CA=committed-artifact, RP=runtime-probed, H=historical. Runtime was not re-probed; no dispatcher path is claimed to succeed.

## Evidence matrix

| Claim | Evidence | Source symbol | Result |
|---|---|---|---|
| get_field_status / get_land_auctions / buildObservation live | SV | `observability.ts:441; land-auctions.ts:121; observe.ts#buildObservation` | PASS |
| MAX_OBSERVED_NOTICES / NEAR_TERM_DEADLINE_DAYS | SV | `observe.ts; observe-alerts.ts` | PASS |
| Lease notice alerts and zoneBriefingAlerts | SV | `observe-alerts.ts; observe-views.ts:2655` | PASS |
| Parcel features + next enabling tool disclosed | SV | `observability.ts:535-570; leases.ts:781 enablingTool` | PASS (FIXED) |

## Complete trace

- **Tool**: Read tools + observation builder; exactly one registry entry per action.
- **Schema**: No caller-forged state keys; alias handling covered by normalizeToolArgKeys.
- **Availability**: Reads available in M/A/E; deadline alerts appear inside NEAR_TERM_DEADLINE_DAYS.
- **Handler**: `buildObservation` assembles notices, deadlines and opportunities from persisted state.
- **Mutation**: None on read; covenant marker is added on a blocked sale (non-destructive).
- **Night**: Alert views refreshed from observe-views slices each tick.
- **State**: Observation is a projection of persisted state, not a source of truth.
- **Observation**: Features, soil class, rent deadlines, zone briefing and next enabling tool are visible.
- **Ledger**: No posting on observation.

## Open findings for this stage

- No open finding: every applicable gate passes in current source (source-verified).

## Regression scenarios

- **Positive:** a correctly formed action reaches the handler, mutates the expected state once and is observable in the next read/NAV.
- **Negative:** a forged price, wrong crop, insufficient cash, invalid zone or blocked precondition is refused with a specific non-destructive code and a disclosed enabling tool.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `tools/registry/observability.ts#get_field_status (soilClass/parcelFeatures)`, `observe-views.ts#zoneBriefingAlerts`. No dispatcher probe, live provider, `bun test` or full suite was run.
