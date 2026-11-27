# Stage 3 — Seasonal capacity windows

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Peak 38, spread 3, pool 12 × 0.85–1.15 (scarcest service) | `contractor-capacity.ts:77,86,93,121-142,150-175` | source-verified | Present |
| Booked share visible; peak exhaustion → `CONTRACTOR_UNAVAILABLE` | `machinery.ts:531-581,2483-2497`; `contractor-capacity.ts:400-414` | source-verified | Present |
| 9-week scan finds an off-peak slot | `machinery.ts:2275-2307`; `contractor-capacity.ts:238-260` | source-verified | Present |

## Trace
`contractorBookedShare` peaks at week 38 with sigma 3 (`contractor-capacity.ts:162-175`), and the 12-crew-day pool is the smallest of all services (`89-99`), so week 38 can exhaust. The nine-week market view publishes `availableCrewDays` and `nextAvailableWeek` (`machinery.ts:558-578`); `bookContractor` refuses with `CONTRACTOR_UNAVAILABLE` and a crew-day-viable next week (`contractor-capacity.ts:400-414`). Hiring too early risks disrupting a standing crop (no explicit guard found for tiling beyond frozen/already-tiled at `machinery.ts:2137-2152`); too late risks untrafficable soil (`FIELD_NOT_TRAFFICABLE` is only checked for `service==='till'` at `2122-2136`, not for `tiling` — see TD-03).

## Verdict
**Partially functional** — capacity mechanics real; trafficability precondition missing for tiling.
