# Stage 4 — Booking, lead time and capacity

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| 9-week scan, unknown field / wrong phase / integer acres | `machinery.ts:2275-2307,2089-2095,2153-2173` | source-verified | Present |
| `crewDays=max(1,ceil(acres/10))`; whole-field acres | `machinery.ts:2176,2273,2474` | source-verified | Present |
| Offer cannot create capacity | `contractor-capacity.ts:344-380`; `machinery.ts:2363-2373` | source-verified | Present |
| Recorded-only semantics persisted with booking | `machinery.ts:2414` | source-verified | Present |

## Trace
The future booking persists `effectKind:'recorded_only'`, `lockedCostCents` and crew days (`machinery.ts:2409-2417`); Night posts cost only (`coop-system.ts:743-749,1141-1199`). Immediate hires skip the marker and may move grain (stage 2). Over-market offers are echoed as ignored (`machinery.ts:2366-2373,2504-2509`); below-quote rejection is future-only (TR-03).

## Verdict
**Partially functional** — booking persistence real; immediate path diverges.
