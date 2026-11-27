# Stage 4 — Booking, lead time and capacity

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| 9-week scan via `nextWeekWithCapacity` family | `machinery.ts:2275-2307`; `contractor-capacity.ts#nextWeekWithCapacityFor:238-260` | source-verified | Present |
| Rejects nonexistent field / wrong phase / non-integer acres | `machinery.ts:2089-2095,2153-2173` | source-verified | Present |
| `crewDays = max(1, ceil(acres/10))`, whole-field acres authoritative | `machinery.ts:2176,2273,2474` | source-verified | Present |
| Offered rate cannot create capacity | `contractor-capacity.ts:344-380`; `machinery.ts:2363-2373` | source-verified | Present |
| `RangeError CONTRACTOR_UNAVAILABLE` at 0%, non-destructive | `commercial-helpers.ts:20-22`; `machinery.ts:2483-2497` | source-verified | Present (tool code, not thrown to agent) |

## Trace
The future-booking branch requires `startDay` (`2052-2065`), rejects same-day (`2214-2223`), caps at `currentWeek+8` (`2275-2307`) and persists a `contractor_booking` item with `amountCents = ratePerAcre*field.acres`, `quantity=crewDays`, `weekIndex`, `effectKind:'field_effect'` (`2404-2442`). Booking ids are sequence-allocated from existing ids (`2376-2384`). The immediate branch checks cash before any field effect (`2511-2520`).

Note: the rate-floor check (`offeredRate < quotedRate` → `VALIDATION_ERROR`) exists only in the future branch (`2346-2362`); an immediate hire with a below-quote `rateCentsPerAcre` is silently ignored (`2504-2509`) (CH-03). Source-level booking capacity is bounded by the physical pool even after reputation adjustment (`contractor-capacity.ts:369-380`).

## Verdict
**Partially functional** — booking and capacity guards are live; the below-quote rejection is branch-specific.
