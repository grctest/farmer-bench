# Stage 3 — Seasonal capacity windows

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Peak 24, spread 3, pool 30 × 0.85–1.15 | `contractor-capacity.ts:74,86,89-99,121-142,150-175` | source-verified | Present |
| Booked share visible; peak exhaustion → `CONTRACTOR_UNAVAILABLE` | `machinery.ts:531-581,2483-2497`; `contractor-capacity.ts:400-414` | source-verified | Present |
| 9-week scan finds a curing window | `machinery.ts:2275-2307`; `contractor-capacity.ts:238-260` | source-verified | Present |

## Trace
`contractorBookedShare` peaks at week 24 with sigma 3 (`contractor-capacity.ts:162-175`); the 30-crew-day pool can fill at the peak. The nine-week market view discloses `availableCrewDays`, `remainingCapacityPct` and `nextAvailableWeek` (`machinery.ts:558-578`), so an agent can compare a curing forecast against capacity. Too early means baling a wet swath: `baleForage` refuses above `WET_BALING_SEVERE_MOISTURE_PCT` and discounts quality when not `ready` (`forage.ts:665-672,694-695`). Too late means rain hits that lower quality (`forage.ts:405-422`).

## Verdict
**Partially functional** — capacity mechanics real; quote count drift (BA-01).
