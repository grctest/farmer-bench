# Stage 10 — Observation and alerts

**Stage verdict:** Functional (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `get_field_status` publishes bounded four-season history | `observability.ts:975` | source-verified |
| `buildObservation`, `MAX_OBSERVED_NOTICES`, `NEAR_TERM_DEADLINE_DAYS` | `engine/observe.ts` | source-verified |
| Lease-notice alerts and enabling tools | `land-auctions.ts:582`; `observe-alerts.ts` | source-verified |
| `zoneBriefingAlerts` under `realism_v1` | `observe-views.ts:2655` | source-verified |

**Trace:** state → `buildObservation` → notices/alerts with enabling tools → agent. No hidden four-season memory: the store is published through the status read. No deadline is disclosed without an enabling tool in the observed lease chain.

**Findings:** none.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `tools/registry/observability.ts#get_field_status (soilClass/parcelFeatures)`, `observe-views.ts#zoneBriefingAlerts`. No dispatcher probe, live provider, `bun test` or full suite was run.
