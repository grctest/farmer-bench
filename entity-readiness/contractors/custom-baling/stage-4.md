# Stage 4 — Booking, lead time and capacity

Persona: seed `farmbench-audit-baling-2026`, `standard`, default opening, 365-day horizon. **Source-verified**; no runtime probe.

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `hire_contractor` with future-booking args (`machinery.ts:971-1016`) |
| Reachable | Pass | field must exist and not be an energy site; acres ≤ field.acres |
| Executed | Pass (source) | `bookContractor` invoked with seed/week/crewDays/context (`machinery.ts:1093-1099`) |
| Effective | Pass | booking persists week/field/acres/service/locked cost; recorded-only |
| Observable + recoverable | Pass/Partial | specific `CONTRACTOR_UNAVAILABLE` + `nextAvailableWeek`; but no curing-window alert (CB-04) |
| Settled + durable | Fail for guard | fractional `acres` persists a non-integer `amountCents` → Night crash (CB-01) |
| Repeatable + economical | Partial | integer-acre contract is not enforced |

## Evidence matrix

| Claim | Exact source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| 9-week scan through `nextWeekWithCapacity` | `contractor-capacity.ts:303-311,177-188` | source-verified | Pass |
| Rejects nonexistent `fieldId` | `machinery.ts:994-997` (`UNKNOWN_FIELD`) | source-verified | Pass |
| Rejects energy-site field | `machinery.ts:998-1000` (`FIELD_IS_ENERGY_SITE`) | source-verified | Pass |
| Acres bounded by field.acres | `machinery.ts:1001-1009` (`CAPACITY_EXCEEDED`) | source-verified | Pass |
| "Rejects phases outside M/A/E" | tool phase `M/A/E` (`machinery.ts:891`); `isToolAvailableInPhase` (`registry.ts:452-468`); dispatcher phase guard (`dispatcher.ts:1025`) | source-verified | Pass (tool-level; there is no separate field-phase gate) |
| `crewDays = max(1, ceil(acres/10))` | `machinery.ts:1092` and `1193` | source-verified | Pass |
| Integer acres enforced | handler accepts any `number` 0<acres≤field.acres (`machinery.ts:1003`); schema `acres` is `type:number` (`input-schema-fallbacks.ts:918`) | source-verified | **Fail (CB-01)** |
| No higher offer creates crew-days | `bookContractor` ignores `offeredRateCents` (`contractor-capacity.ts:270,274-287`); `crewDays` passed in from acres | source-verified | Pass |
| `RangeError CONTRACTOR_UNAVAILABLE` at 0% specific/non-destructive | `machinery.ts:1100-1110` returns code without mutating state; `contractor-capacity.ts:283-317` | source-verified | Pass (dispatcher classifies `RangeError` as `HARNESS_ERROR` if it escaped, but handler converts it to a result code) |
| Successful booking persists week/field/acres/service/locked cost | `machinery.ts:1149-1164` (`dueDay`, `supplierId: fieldId`, `acres`, `productId: service`, `amountCents`) | source-verified | Pass |
| Recorded-only semantics persist with booking | booking item has no feed/inventory field; `coop-system.ts:321-399` ignores `baling` | source-verified | Pass |
| Booking id uniqueness | `machinery.ts:1135-1143` (sequence scan against existing ids) | source-verified | Pass |

## Full trace

- **Public tool/action + schema:** `hire_contractor` `{service:'baling', fieldId, acres, rateCentsPerAcre?, startDay|bookOnly, boundaryId?, grade?, cancellationPct?}`; closed generated schema keys in `input-schema-fallbacks.json`.
- **Registration/availability predicate:** `registry.ts:380-429,498-517`; external-labour gate at `registry.ts:510-512`; phase `M/A/E` at `machinery.ts:891`.
- **Handler:** `machinery.ts:894-1425`; future path `1016-1191` (validation `1017-1080`, limit `1081-1090`, capacity `1091-1110`, rate floor `1111-1129`, persist `1130-1189`).
- **Engine mutation:** `bookContractor` (`contractor-capacity.ts:265-318`) checks `availableCrewDays = floor(remaining% * pool)` (`280-283`) and returns quote-based rate; no cash is debited at booking (`machinery.ts:1012-1015` comment). `contractorAdjustedRemainingPct` (`contractor-capacity.ts:327-340`) applies the farm's prior bookings and reputation.
- **Scheduler/Night caller:** `settleDueContractorBookings` (`coop-system.ts:402-515`) at due date; wiring `labor-system.ts:606-611`.
- **Persisted state + invariants:** `contractor_booking` scheduled item (`machinery.ts:1149-1159`); `invariants.ts:831-832` checks unique scheduled ids; no integer check on `amountCents` (CB-01); `upcomingObligationItems` filters non-integer amounts (`obligations-night.ts:72`), so a fractional payable is invisible there too.
- **Observation/alert:** `observe-views.ts:2372-2384` lists booking id/dueDay/amountCents; `get_contractor_market` returns `nextWeekWithCapacity`.
- **Ledger/NAV settlement:** no posting at booking; full `lockedCostCents` posted once at Night (`coop-system.ts:480-492`), or 25% penalty on cancel (`machinery.ts:1459-1475`).
- **Exact source symbols:** as in the matrix. Evidence class **source-verified**; the nightly crash consequence is source-derived, not runtime-probed.

## Stage verdict

Booking/capacity behavior is **source-verified functional except for the integer-acre contract** (CB-01 Critical).
