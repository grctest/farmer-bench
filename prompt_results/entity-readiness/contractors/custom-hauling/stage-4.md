# Stage 4 — Booking, lead time and capacity

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| 9-week scan, unknown field / wrong phase / integer acres | `machinery.ts:2275-2307,2089-2095,2153-2173` | source-verified | Present |
| `crewDays=max(1,ceil(acres/10))`, whole-field acres | `machinery.ts:2176,2273,2474` | source-verified | Present |
| Offer cannot create capacity | `contractor-capacity.ts:344-380`; `machinery.ts:2363-2373` | source-verified | Present |
| Recorded-only semantics persisted with booking | `machinery.ts:2414` (`effectKind`) | source-verified | Present |
| Below-quote rejection | `machinery.ts:2346-2362` (future only) | source-verified | Branch-limited (HL-03) |

## Trace
The future booking persists `effectKind:'recorded_only'` (`machinery.ts:2414`) plus `lockedCostCents` and `crewDays` (`2409-2411`). Night settlement explicitly skips field effects for that marker (`coop-system.ts:743-749`) and discloses "recorded only — no grain moved" in the settlement notice (`1190`). Immediate hires skip the marker path entirely and may move grain (stage 2). A caller cannot reduce freight by overpaying: the rate is `quotedRatePerAcre` (`2365`) and the over-market offer is echoed as ignored (`2366-2373`).

## Verdict
**Partially functional** — booking persistence and capacity guards are sound; immediate path diverges from recorded-only semantics.
