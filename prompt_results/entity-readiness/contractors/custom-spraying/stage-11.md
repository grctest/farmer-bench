# Stage 11 — Observation and the next enabling tool

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Quotes / booked share / crew-days / booked week/field / locked cost / application-run state / external labour | `machinery.ts:531-581,1982-1999`; booking item `2404-2437`; `observe.ts:2443` | source-verified | Partial in compact observation |
| `ENABLING_TOOL_REQUIRED` alert names `spray_field` and the closed gate | `machinery.ts:2819-2828`; `coop-system.ts:1112-1119` (forfeiture notice) | source-verified | Only when product/rate missing or at Night forfeiture |
| Alert on a live spray booking naming the next action | `observe-alerts.ts:1613-1691` (till/bale/plant helpers only) | source-verified | **Absent for spraying** |

## Trace
The market reads disclose nine weeks of quotes, adjusted capacity, `nextAvailableWeek`, `contractorScore` and `cancellationPct` (`machinery.ts:546-578,1982-1999`). A missing-product/rate refusal names `spray_field` (`2824`), and a booked spray lacking a completed application is forfeited with a specific Night notice (`coop-system.ts:1112-1119`). However, there is no observation alert for a live spraying booking: the agent must call `get_contractor_market` and remember to run `spray_field` with `bookingId` before the due Night. `buildObservation` itself publishes only `allowExternalLabor` (`observe.ts:2443`) and generic counts. This friction is compounded by SP-01: after a valid immediate spray no enabling hint is emitted because no enabling step is required.

## Verdict
**Partially functional** — read tools disclose enough to plan, but compact observation lacks a spray-booking next-tool alert.
