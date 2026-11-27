# Stage 3 — Seasonal capacity windows

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Peak 31, spread 3, pool 60 × 0.85–1.15 | `contractor-capacity.ts:75,86,89-99,121-142,150-175` | source-verified | Present |
| Booked share visible before committing | `machinery.ts:531-581,1967-2002` | source-verified | Present (9 weeks) |
| 9-week scan / peak exhaustion `CONTRACTOR_UNAVAILABLE` | `machinery.ts:2275-2307,2483-2497`; `contractor-capacity.ts:238-260,409-414` | source-verified | Present |

## Trace
`contractorBookedShare` peaks at week 31 with sigma 3 (`contractor-capacity.ts:162-175`); the 60-crew-day pool can fill at the post-harvest peak. The nine-week market view publishes `bookedCrewDays`, `remainingCapacityPct`, `availableCrewDays` and `nextAvailableWeek` (`machinery.ts:558-578`), and refusals name a crew-day-viable next week (`contractor-capacity.ts:400-414`). Too-early or too-late timing is an agent decision; neither capacity nor maturity gates the recorded-only booking beyond phase M/A/E.

## Verdict
**Partially functional** — mechanics source-verified; quote count drift (HL-01).
