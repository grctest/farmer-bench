# Stage 2 — Pool baseline

Trace `contractorPoolCrewDays`; does it reflect the true currently available shared pool for the week?

## Verdict: Functional

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | pure helper |
| Registration/availability | public via `engine-operations.ts:33` |
| Handler | `contractorWeekQuote` (`contractor-capacity.ts:311-344`) |
| Engine mutation | none |
| Scheduler/Night caller | n/a |
| Persisted state/invariants | seeded draw only |
| Observation/alert | `poolCrewDays` in market view |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/contractor-capacity.ts:121-142` |
| Evidence class | source-verified |

## Trace

`contractorPoolCrewDays(seed, service, weekIndex, yearIndex)` draws one seeded uniform from the `contractors` stream and returns `max(1, round(base * (0.85 + 0.3 * draw)))` (`contractor-capacity.ts:133-141`), so the pool varies 0.85-1.15× around `BASE_POOL_CREW_DAYS` (`:89-99`). It is keyed by both `weekIndex` and `yearIndex` (`:136`), so each week/year has an independent, reproducible pool. `contractorWeekQuote` combines it with the NPC booked share (`:317-329`). This is the authoritative total physical pool; the agent-specific available portion is derived in stage 3.
