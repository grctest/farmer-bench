# Stage 3 — Seasonal capacity windows

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Peak 31, spread 3, pool 50 × 0.85–1.15 | `contractor-capacity.ts:78,86,89-99,121-142,150-175` | source-verified | Present |
| Booked share visible; peak exhaustion → `CONTRACTOR_UNAVAILABLE` | `machinery.ts:531-581,2483-2497`; `contractor-capacity.ts:400-414` | source-verified | Present |
| 9-week scan finds a workable slot | `machinery.ts:2275-2307`; `contractor-capacity.ts:238-260` | source-verified | Present |

## Trace
`contractorBookedShare` peaks at week 31 with sigma 3 (`contractor-capacity.ts:162-175`), and the 50-crew-day pool can fill post-harvest. The nine-week market view publishes `availableCrewDays`, `remainingCapacityPct` and `nextAvailableWeek` (`machinery.ts:558-578`), and a full week returns `CONTRACTOR_UNAVAILABLE` with a crew-day-viable next week (`contractor-capacity.ts:400-414`). Timing trade-offs (booking before grain exists vs after) are agent decisions; no crop-state gate applies to a recorded-only booking.

## Verdict
**Partially functional** — capacity mechanics real; quote count drift (TR-01).
