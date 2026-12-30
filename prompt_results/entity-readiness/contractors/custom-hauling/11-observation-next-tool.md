# 11. Observation and the next enabling tool

## Scope

Verify `buildObservation` and `runTick` disclose the 8-week quotes, booked share, remaining crew-days, booked week/field, locked cost, recorded-only status and external-labour policy; and that alerts name the next action (wait for grain, rebook, meet the quote, run the delivery path, or cancel).

## Trace

| Gate | Trace | Evidence | Result |
|---|---|---|---|
| **Exposed** | Observation `contractor` object carries `bookings` (id, service, fieldId, weekIndex, crewDays, lockedCostCents, recordedOnly, nextEnablingTool, standing deltas, cancellation penalty) plus `quotes` for every service, including `hauling` 8-week rows (pool, seeded/booked days, remaining, available, quoted rate, peak week, nextAvailableWeek). Top-level `allowExternalLabor` is present. | `observe-views.ts:8089-8525`; `observe.ts:4677-4760,6038` | source-verified + runtime-probed |
| **Reachable** | Observation is built per provider round in `buildObservation`; `runTick` commits the state and invariant checks; the probe called public tools + `buildObservation`. | `observe.ts:5509-5525`; `tick.ts:83-137`; probe `bookedHire` | runtime-probed |
| **Executed** | Probe observation booking had `recordedOnly:true`, `nextEnablingTool:'haul_load'`, `lockedCostCents:28000`, week/field/crewDays, `remainingCapacityPct:92.86`; hauling quotes had 8 weeks; `allowExternalLabor:true`. Settlement notice named `schedule_delivery/scheduleHaul/haul_load/sell_spot`. | probe `bookedHire`, `nightSettlement` | runtime-probed |
| **Effective** | Quotes and booked share are state-derived; the tool response and settlement notice name the separate delivery path. However the observation booking `remainingCapacityPct` is computed on a reduced basis (F-05), the shared market block differs (F-04), and there is no hauling-specific alert (F-08). | `observe-views.ts:8112-8150,8205-8235`; `observe-alerts.ts:3243-3355` | source-verified + runtime-probed |
| **Observable & recoverable** | `nextEnablingTool` is present in tool data and booking rows; `get_contractor_market` hint is attached to `CONTRACTOR_UNAVAILABLE` notices; the settlement notice is explicit. Recovery does not require hidden state; the agent can inspect `get_contractor_market` and `get_machinery_status`. Missing: an alert for hauling/trucking bookings and a `next` field on `scheduledDeadline` for hauling. | `observe-alerts.ts:736-757,3267-3355`; probe | source-verified + runtime-probed |
| **Settled & durable** | Observation is rebuilt from persisted state; no hidden state. | `observe.ts:5509-5525` | source-verified |
| **Repeatable & economical** | Fixed-seed observation is deterministic; economic guidance is limited by the quoting/alert gaps above. | probe output | runtime-probed |

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Outcome |
|---|---|---|---|
| 8-week hauling quotes in observation | `quoteWeeksFor`, `contractor.quotes.hauling` | source-verified + runtime-probed | pass |
| Booked share/remaining crew-days visible | `contractorWeeks` fields | runtime-probed | pass |
| Booked week/field/locked cost visible | `contractor.bookings` | runtime-probed | pass |
| Recorded-only and next tool visible | `recordedOnly`, `nextEnablingTool` | runtime-probed | pass |
| External-labour policy visible | `allowExternalLabor` | runtime-probed | pass |
| Observation booking capacity consistent | `observe-views.ts:8112-8150` | runtime-probed | F-05 Medium |
| Shared market capacity consistent | `foundation.ts` | runtime-probed | F-04 Medium |
| Hauling alert names next action | `contractorBookingAlerts`, `scheduledDeadline` | source-verified | F-08 Medium |
| Settlement notice names delivery tools | `coop-system.ts:1577-1579` | runtime-probed | pass |

## Findings

- **F-08 (Medium)** no hauling/trucking alert in `contractorBookingAlerts` and no enabling tool on `scheduledDeadline` for hauling.
- **F-05 (Medium)** observation booking capacity uses a reduced context (92.86 vs market 45.45 in probe).
- **F-04 (Medium)** shared market capacity/price differs from the market tool.

## Stage verdict

**Partially functional.** The observation and settlement notice disclose the required booking, recorded-only and next-tool facts, but the alert channel is silent for hauling, and the booking-row capacity readout can contradict the market quote.

