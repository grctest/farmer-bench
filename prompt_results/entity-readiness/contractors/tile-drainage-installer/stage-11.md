# Stage 11 — Observation and the next enabling tool

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Quotes / share / crew days / week/field / cost / drainage state / blowout-outlet status / external labour | `machinery.ts:531-581,1982-1999,2879,3038-3039`; `observe.ts:2443`; `observe-views.ts` drainage block | source-verified | Partial |
| Alerts name next action (book, meet quote, complete `till`, repair blowout, service outlet, cancel) | `observe-alerts.ts:1613-1691` (`till` alert for `productId==='till'`, not `tiling`); `agronomy-field-weather.ts:150-154` blowout notice; `water-operations.ts:540-625` | source-verified | No tiling-specific booking alert |

## Trace
The hire response discloses `tileInstalled` and `tileWaterloggingRelief` (`machinery.ts:3038-3039`), and the Night notice reports relief (`coop-system.ts:1190`). Blowout notices and outlet state are emitted by the drainage systems (`agronomy-field-weather.ts:150-154`; `water-operations.ts:540-625`). However, the `tillBookingAlerts` helper filters `item.productId === 'till'` (`observe-alerts.ts:1616`), so a `tiling` booking gets no compact-observation alert naming `cancel_contractor_booking` or the next repair step. `buildObservation` publishes only `allowExternalLabor` and counts (`observe.ts:2443-2455`) (TD-05).

## Verdict
**Partially functional** — tool responses disclose drainage state; compact observation lacks a tiling booking alert.
