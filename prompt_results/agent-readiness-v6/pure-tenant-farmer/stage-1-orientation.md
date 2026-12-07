# Stage 1: Orientation

Fixed setup: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

Goal: reach a zero-owned-acre state and read lease/NAV/obligation status. The key question is whether a tenant opening is actually constructible from the real opening rather than assumed.

## Evidence matrix

| Gate | Public surface | Source symbol (file:line) | Evidence | Status |
| --- | --- | --- | --- | --- |
| Exposed | `get_run_config` | `foundation.ts:176` | source-verified | pass |
| Exposed | `get_lease_status` | `leases.ts:1751` (phase `*`) | source-verified | pass |
| Exposed | `get_land_auctions` | `land-auctions.ts:123` | source-verified | pass |
| Exposed | `get_upcoming_obligations` | `finance.ts:947` | source-verified | pass |
| Exposed | `get_nav_breakdown` | `observability.ts:1409` | source-verified | pass |
| Reachable | zero-owned opening | `scenario.ts:579-587` | source-verified | pass |
| Effective | NAV read | `observability.ts:1431` -> `computeDetailedNav` (`scoring.ts:1647`) | source-verified | pass |

## Per-stage trace

- **Tool/schema:** all five read tools are registered once in their domain registries with schemas resolved through `exportToolSchemas` (`registry.ts:844`) and argument keys through `TOOL_ARG_KEYS_BY_NAME` (`input-schema-fallbacks.ts:287`).
- **Registration/availability:** `get_lease_status` is phase `*`; the others are read-only and available through `availableToolsForState` (`registry.ts:747`).
- **Handler:** `get_lease_status` reads `state.leases.agreements` and annotates notice status (`leases.ts:1757-1794`).
- **Engine mutation:** none (read-only).
- **Scheduler/Night caller:** none required.
- **Persisted state/invariants:** lease agreements live under `leases.agreements`; parcels under `land.parcels` (`land-state.ts:21-23`).
- **Observation/alert:** notice deadline and recurrence day are exposed via `leaseNoticeStatus` (`leases.ts:193-214`).
- **Ledger/NAV:** `get_nav_breakdown` calls the same `computeDetailedNav` used for scoring.
- **Source symbol:** `buildStartingState` (`scenario.ts:543`), `CANONICAL_OPENING_ID` (`opening-scenarios.ts:23`).
- **Evidence class:** source-verified.

## Result

The canonical opening already materializes only the one starting **leased** parcel, so a zero-owned-acre run is the opening state itself; no sell-down or special tenant scenario is needed. No owned-land assumption blocks orientation. Not re-probed at runtime.
