# Stage 11 — Observation and the next enabling tool

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Quotes/share/crew days/week/field/cost/recorded-only/external labour | `machinery.ts:531-581,1982-1999,2455-2458`; `observe.ts:2443` | source-verified | Partial in compact observation |
| Alerts name next action (wait for grain, rebook, meet quote, real delivery under driver rules, cancel) | `machinery.ts:2557,3025-3027`; `coop-system.ts:1190`; `observe-alerts.ts:1613-1691` | source-verified | No trucking-specific booking alert |

## Trace
Market reads publish nine weeks of quotes, share, crew days, score and `cancellationPct` (`machinery.ts:546-578,1982-1999`). The hire response flags `recordedOnly` and names `haul_load` (`2457-2458,3023-3027`) and the Night notice names `schedule_delivery`/`scheduleHaul`/`haul_load`/`sell_spot` (`coop-system.ts:1190`). Compact `buildObservation` publishes only `allowExternalLabor` and counts (`observe.ts:2443-2455`), and `observe-alerts.ts` has no trucking booking alert (TR-04). No CDL/axle status is published by this service.

## Verdict
**Partially functional** — tool responses disclose enough to plan; compact observation is thin.
