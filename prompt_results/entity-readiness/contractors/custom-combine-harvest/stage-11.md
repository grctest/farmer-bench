# Stage 11 — Observation and the next enabling tool

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| 8-week quotes / booked share / crew-days | `machinery.ts:715-720,1967-2002` | source-verified | Present as **9 weeks** |
| Booked week/field/locked cost / maturity / external labour | booking item `machinery.ts:2404-2442`; `observe.ts:2443` (`allowExternalLabor`); `CROP_NOT_MATURE` data `2583-2592` | source-verified | Partial in compact observation |
| Alerts name the exact gate that closed | `observe-alerts.ts#tillBookingAlerts:1613-1634`, `#contractorBookingAlerts:1637-1691`, `#haulOrderAlerts:1697+` | source-verified | No harvest-specific alert helper |

## Trace
The dedicated reads `get_machinery_status` and `get_contractor_market` publish quotes, adjusted remaining capacity, available crew-days, `nextAvailableWeek`, `contractorScore` and `cancellationPct` (`machinery.ts:531-581,1982-1999`). A `CROP_NOT_MATURE` refusal names `advance_one_day` and `nextCheckDay` (`2583-2592`). However, `buildObservation` only publishes `allowExternalLabor` and generic booking counts (`observe.ts:2443-2455`), and `observe-alerts.ts` has dedicated helpers for `till`, `baling` and `plant` bookings but none for `combine_harvest`. An agent relying on the compact observation cannot see the locked week/field/cost for a harvest booking or the maturity state of the target stand without calling the tool reads (CH-06).

## Verdict
**Partially functional** — public reads are complete; compact observation/alerts omit harvest booking detail and next-tool hints.
