# Stage 3 — Seasonal capacity windows

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe (no specific seeded week values claimed).

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Peak 16, spread 3, pool 40 × 0.85–1.15 | `contractor-capacity.ts:76,86,89-99,121-142,150-175` | source-verified | Present |
| Booked share visible before committing | `machinery.ts#contractorMarketView:531-581` | source-verified | Present (9 weeks) |
| 9-week scan finds earlier slot | `contractor-capacity.ts#nextWeekWithCapacityFor:238-260`; `machinery.ts:2284-2289` | source-verified | Present |
| Peak exhaustion returns `CONTRACTOR_UNAVAILABLE` | `machinery.ts:2483-2497,2325-2339` | source-verified | Present |

## Trace
`contractorBookedShare` peaks at week 16 with sigma 3 (`contractor-capacity.ts:162-175`); `contractorWeekQuote` converts share into `bookedCrewDays` (`321-323`). A pest window coinciding with week 16 can therefore exhaust the 40-crew-day pool, and `bookContractor` refuses with a next-week hint derived from a crew-day-aware scan (`400-414`). No silent queue exists. The earlier-slot decision is the agent's: the market view discloses all nine weeks with `availableCrewDays` and `quotedRateCents`.

## Verdict
**Partially functional** — capacity mechanics source-verified; documented quote count differs (SP-02).
