# Gate 5 — Observable and recoverable (refreshed)

**Gate:** observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Specific safety codes | `PAYLOAD_EXCEEDED`, `GVW_BREACH`, `SPRING_FROST_AXLE_LIMIT`, `AXLE_FROST_LIMIT`, `REGULATORY_BLOCK`, `FUEL_RESERVE_INSUFFICIENT` | source-verified |
| Exemption radius published | `cdlExemptMiles` (`observe-views.ts:4738`) | source-verified |
| Non-destructive rejection | gate verdict before slot; freight unposted on activation failure (`logistics.ts:1198-1228`) | source-verified |
| Driver observation complete | role, skill, certs, wage, hours, fuel, load, queue, blocked hauls (`observe-views.ts:4691-4746`) | source-verified |
| Weight display inherits 56 lb/bu | LOG-01 | source-verified |
| Specialty enabling tool misleading | LOG-06 | source-verified |

## Trace

- Tool: `get_observation`, `get_elevator_matrix`, `get_action_capacity`; Observation: crew readiness + haul verdicts; Symbols: `buildObservation`, `activeLoad`, `blockedHauls`; Class: source-verified.

## Assessment

**Pass with caveat** (LOG-01, LOG-06). See [stage-11](stage-11-observation-and-enabling-tool.md).
