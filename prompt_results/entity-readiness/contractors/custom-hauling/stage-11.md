# Stage 11 — Observation and the next enabling tool

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Quotes / booked share / crew days / week/field / locked cost / recorded-only / external labour | `machinery.ts:531-581,1982-1999,2455-2458`; `observe.ts:2443` | source-verified | Partial in compact observation |
| Alerts name next action | `machinery.ts:2557,3025-3027`; `coop-system.ts:1190`; `observe-alerts.ts:1613-1691` | source-verified | No hauling-specific booking alert |

## Trace
The hire response explicitly flags `recordedOnly` and names `haul_load` for recorded-only bookings (`machinery.ts:2457-2458,3023-3027`), and the Night notice names `schedule_delivery`/`scheduleHaul`/`haul_load`/`sell_spot` (`coop-system.ts:1190`). The market reads publish quotes, share, crew days and score (`machinery.ts:546-578`). Compact `buildObservation` publishes only `allowExternalLabor` and generic counts (`observe.ts:2443-2455`), and `observe-alerts.ts` has no hauling booking alert (HL-04). An agent relying on observation alone cannot see that a paid booking has no delivery effect.

## Verdict
**Partially functional** — tool responses are explicit; compact observation is thin.
