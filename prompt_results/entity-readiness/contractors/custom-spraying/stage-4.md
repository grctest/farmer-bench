# Stage 4 — Booking, lead time and capacity

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| 9-week forward scan | `machinery.ts:2275-2307`; `contractor-capacity.ts:238-260` | source-verified | Present |
| Unknown field / wrong phase / integer acres / `crewDays=max(1,ceil(acres/10))` | `machinery.ts:2089-2095,2153-2173,2176,2273,2474` | source-verified | Present |
| Higher offer cannot create capacity | `contractor-capacity.ts:344-380`; `machinery.ts:2363-2373` | source-verified | Present |
| Enabling spray can only consume a persisted booking | `coop-system.ts#boundSprayApplication:690-701` (field + `bookingId` match) | source-verified | Present on booked path |
| Below-quote rejection | `machinery.ts:2346-2362` (future only) | source-verified | Branch-limited (SP-03) |

## Trace
The future branch persists `contractorSpec` (service, field, week, crew days, acres, rate, optional boundary/grade) on the scheduled item (`machinery.ts:2418-2437`). Night matches a completed `spray_field` order by both field and `bookingId` (`coop-system.ts:694-700`) — a caller cannot settle a sprayed booking with an unrelated order. The immediate branch does not create a booking and cannot be bound; it applies the spray directly (`machinery.ts:2835-2864`). A below-quote offer is rejected only in the future branch; the immediate path ignores it (`2504-2509`).

## Verdict
**Partially functional** — booked binding is sound; immediate path bypasses the enabling contract.
