# Stage 10 — Observation and alerts (field history)

**Verdict: Fully functional** [source-verified] for the field-level bounded memory, deadlines and next enabling tools. Runtime not re-probed. The per-zone history disclosure gap is recorded at stage 7 (FH-C); the named symbols at this stage are all live.

## Gate classification

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `get_field_status`, `get_land_auctions`, `buildObservation`, notice tools all registered once and provider-visible. |
| Reachable | Pass | Observe domain tools are phase `'*'`; no hidden prerequisite for field reads. |
| Executed | Pass | `buildObservation` projects views; alerts assembled via `observe-views.ts`/`observe-alerts.ts`. |
| Effective | Pass | Memory/quality/deadline values are real state projections; `enablingTool` references validated by `validateRegisteredToolReference`. |
| Observable/recoverable | Pass (field-level) | Bounded 4-season memory, lease-notice alerts, `MAX_OBSERVED_NOTICES` cap, near-term deadline window, enabling tools. |
| Settled/durable | Pass | Observation is read-only; underlying state validated by invariants. |
| Repeatable/economical | Pass (technical) | Deterministic caps/projections; economics not probed. |

## Evidence matrix

| Claim | Source symbol | Class | Notes |
|---|---|---|---|
| `get_field_status` discloses bounded four-season memory | `observability.ts:1115-1121` | source-verified | `.slice(-4)` with cropId/yearIndex/yield |
| `get_land_auctions` exposed | `registry/land-auctions.ts:124-126` | source-verified | Single registration |
| `buildObservation` projects quality/rotation readiness | `observe.ts#buildObservation:699`; rotation view `:303-316` (`enablingTool:'check_rotation'`) | source-verified | `check_rotation` is a paddock tool (`housing.ts:1142`); crop rotation memory is in `get_field_status` |
| `MAX_OBSERVED_NOTICES = 100`, `NEAR_TERM_DEADLINE_DAYS = 3` | `observe-views.ts:30,33`; consumers `:5128,5225-5229`; imported `observe.ts:3538-3539` | source-verified | Notice volume bounded |
| Lease-notice alerts | `registry/leases.ts#leaseNoticeStatus:220-242`, `:1940`; `observe-alerts.ts#noticeEnablingTool:1142/1162` | source-verified | Publishes deadline and recovery tool |
| `zoneBriefingAlerts` under `realism_v1` | `realism/zone-observation.ts:45`, caller `observe-views.ts:5034` | source-verified | Live; does not disclose crop history (FH-C) |
| Enabling-tool validation | `enabling-tool-integrity.ts#validateRegisteredToolReference`; registry pushes names at construction | source-verified | Bad references become `EMPTY_REFERENCE`/`UNKNOWN_TOOL` |

## Complete trace

- **Public tool/action & schema:** `get_field_status` (`field_ids`, `include_zones`, paging), `get_land_auctions` (paging), `get_lease_status`, `get_zone_alerts`, `get_zone_detail`; `observe` response assembled by `buildObservation`.
- **Registration & availability predicate:** `observability.ts` and `land-auctions.ts` registries; `phase:'*'` for reads; `providerVisibleTools` admission and `exportToolSchemas`.
- **Handler:** `get_field_status.invoke`, `get_land_auctions.invoke`, `buildObservation` projection, `buildZoneAlerts`/`zoneBriefingAlerts`.
- **Engine mutation:** none (read-only); `installRegisteredToolNames` validates refs at construction (`registry.ts:973`).
- **Scheduler/Night caller:** observation read at any phase; alerts refreshed from state on each `buildObservation`.
- **Persisted state & invariants:** underlying `FieldState`, leases, obligations, zones; `assertStateInvariants` sweep.
- **Observation/alert:** caps and deadline windows above; rejection codes `UNKNOWN_ID`, `BATCH_TOO_LARGE`, `SOIL_TEST_PENDING`, `ROTATION_REJECTED` all specific and non-destructive.
- **Ledger/NAV settlement:** none; observations quote persisted/derived truth but post nothing.
- **Exact source symbols:** `observability.ts#get_field_status`, `land-auctions.ts#get_land_auctions`, `observe.ts#buildObservation`, `observe-views.ts#MAX_OBSERVED_NOTICES`, `#NEAR_TERM_DEADLINE_DAYS`, `realism/zone-observation.ts#zoneBriefingAlerts`.
