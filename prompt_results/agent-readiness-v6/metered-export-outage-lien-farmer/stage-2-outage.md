# Stage 2 - Outage

The seeded `power_outage` event cuts grid power for its documented multi-day window, pauses export and reports an actionable incident.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | `power_outage` is a catalog event id (`src/farmbench/engine/events.ts:428,738`) and a compound-disaster step kind (`weather-compound-disasters.ts:10,52,91`). |
| Reachable | pass | Catalog events trigger through the events engine; `GRID_OUTAGE_EVENT_IDS` includes it (`events.ts:426-433`). |
| Executed | pass | `reportGridOutage(base, ..., event.eventId)` is called for triggered grid-outage events (`events.ts:1138-1147`). |
| Effective | pass | `reportGridOutage` sets `gridUp:false`, `outageDaysRemaining`, and a normalized `cause` (`power-system.ts:256-305`). Export settlement sees `GRID_DOWN` and refuses (`diversification.ts:134-135`). |
| Observable | pass | Notice `STORM_GRID_OUTAGE` describes the outage and the enabling tools (`events.ts:1149-1169`); an incident is auto-opened (`events.ts:1112-1136`). |
| Settled | pass | `advancePowerNight` decrements remaining nights and restores `gridUp` at zero (`power-system.ts:350-381`). |
| Repeatable | pass | Bounded by `MAX_OUTAGE_DAYS = 30`; re-report while out returns `ALREADY_OUT` unless extending (`power-system.ts:249-267`). |

## Full trace

- Public tool / action: event-driven (`power_outage`), not a direct tool.
- Registration / availability: `GRID_OUTAGE_EVENT_IDS` (`events.ts:426`).
- Handler: events engine loop (`events.ts:1138`).
- Engine mutation: `reportGridOutage` (`power-system.ts:227`).
- Scheduler / Night caller: `advancePowerNight` (`power-system.ts:342`).
- Persisted state / invariants: `PowerState.gridUp`, `outageDaysRemaining`, `cause`, `generatorFuelL`.
- Observation / alert: `STORM_GRID_OUTAGE` notice; incident handoff.
- Ledger / NAV: fuel cost posted on carried nights (`power-system.ts:356-372`); NAV availability bucket from `derivePowerAvailabilityFactor` (`power-system.ts:175-195`).
- Source symbol: `src/farmbench/engine/events.ts#GRID_OUTAGE_EVENT_IDS`, `src/farmbench/engine/power-system.ts#reportGridOutage`.
- Evidence class: source-verified.

## M104-01 status (re-audited, not re-reported as open)

The prior Low claim was that a caller `cause` is persisted verbatim. Current `reportGridOutage` normalizes it against `knownCauses` and stores `unclassified` for anything unknown (`power-system.ts:268-283`). Not reproducible.
