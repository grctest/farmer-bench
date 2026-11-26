# Stage 4 — Booking, lead time and capacity

**Stage verdict: Partially functional.** The 9-week scan, non-existent-field
rejection, M/A/E phase lock, `crewDays = max(1, ceil(acres/10))`, quote floor,
unique booking id and non-destructive `CONTRACTOR_UNAVAILABLE` are live. Fractional
acres and discarded spec terms remain (CD-05, CD-13).

## Persona anchors

Seed `1`, `standard`, horizon day 1–365. The persona books `service: 'drill'`,
`fieldId: 'F-002'`, `startDay: 42`, `acres: 10`, `rateCentsPerAcre` at or above
the published quote floor, and rejects any `startDay` that would miss week 6.

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| `bookContractor` scans 9 weeks | source-verified | `contractor-capacity.ts#bookContractor` :301-317 | loop `week <= weekIndex + 8` :304 |
| Nonexistent `fieldId` rejected | source-verified | `machinery.ts:994-997` | `UNKNOWN_FIELD`, unchanged state |
| Phases outside M/A/E rejected | source-verified | `machinery.ts:891` phase decl; `registry.ts#toolsForPhase` :480-483; dispatcher phase check | no `hire_contractor` in night/reflection |
| Integer acres enforced | source-verified | `machinery.ts:1001-1009` | **not enforced** — CD-05 |
| `crewDays = max(1, ceil(acres/10))` | source-verified | `machinery.ts:1092` and `:1193` | exact formula present |
| Higher offer cannot create capacity | source-verified | `contractor-capacity.ts:265-283` | `offeredRateCents` unused |
| 0% `CONTRACTOR_UNAVAILABLE` specific, non-destructive | source-verified | `machinery.ts:1100-1110`, `:1201-1211` | returns unchanged state + `nextAvailableWeek` |
| Successful booking persists week/field/acres/service/locked cost | source-verified | `machinery.ts:1130-1164` | `amountCents` locked cost, `productId` service, `supplierId` field, `dueDay` week |
| Enabling `plant_field` consumes persisted booking | source-verified | `registry-work-order-planting.ts:385-1123` | **no** — CD-07 |
| Booking id unique | source-verified | `machinery.ts:1135-1143` | sequence loop against `usedBookingIds` |
| Booking limit enforced | source-verified | `machinery.ts:1081-1090`, `state/foundation-seams.ts#FOUNDATION_BOUNDS` | `BOOKING_LIMIT_EXCEEDED` |
| Quoted rate floor `ceil(rateCents/10)` | source-verified | `machinery.ts:1111-1128` | below-quote → `VALIDATION_ERROR` |

## Full trace

| Trace element | Detail |
|---|---|
| Public tool/action + exact schema | `hire_contractor` with `service:'drill'`, `fieldId`, `acres`, `startDay` or `bookOnly`, `endDay`, `boundaryId`, `grade`, `cancellationPct`, `rateCentsPerAcre`; closed fallback schema in `input-schema-fallbacks.json` admits all of these. |
| Registration / availability predicate | Phase `M/A/E` (`machinery.ts:891`); `availableToolsForState` external-labour gate `registry.ts:510-512`; dispatcher gate `dispatcher.ts:966-979`. |
| Handler | `machinery.ts#hire_contractor` :894-1425; booking branch :1016-1191. |
| Engine mutation | Append `contractor_booking` `ScheduledItemState` :1149-1164. No cash debit at booking ("holds no cash" comment :1012-1015). |
| Scheduler/Night caller | `obligations-night.ts#PAYABLE_SCHEDULED_KINDS` :46-50 lists `contractor_booking` in the payable wall; `coop-system.ts#settleDueContractorBookings` :402-515 charges at due Night via `labor-system.ts:606-611`. |
| Persisted state + invariants | `state.scheduled[]` with `dueDay`, `dueYearIndex`, `amountCents`, `quantity`, `unit`, `supplierId`; `assertStateInvariants` `tick.ts:102-103` (no dedicated contractor-booking invariant found in `state/invariants*.ts`). |
| Observation / alert | booking echoed in handler data `bookingId`, `weekIndex`, `remainingCapacityPct`, `cancellationPenaltyCents` :1166-1189; `observe-views.ts:2372-2384`; payable wall `finance/obligations-night.ts:104-114`. |
| Ledger / NAV settlement | No posting at booking; locked cost becomes a payable and is charged once at Night (`coop-system.ts:480-492`). |
| Exact source symbols | `contractor-capacity.ts#bookContractor#nextWeekWithCapacity#contractorBookingResult`, `machinery.ts#hire_contractor#bookedCrewDaysForWeek#contractorContext`, `state/foundation-seams.ts#FOUNDATION_BOUNDS`, `finance/obligations-night.ts#upcomingObligationItems`. |
| Evidence class | source-verified. |

## Gate disposition

- **Exposed:** pass.
- **Reachable:** pass for a correct M/A/E call with a real field and funded state.
- **Executed:** pass — scheduling item persists with actionable Night path.
- **Effective:** partial — capacity drawdown reads `state.scheduled` via `bookedCrewDaysForWeek` :105-118; the enabling action does not consume the booking (CD-07).
- **Observable/recoverable:** partial — payable wall and notice exist, but spec terms are lost (CD-13) and the next-week hint can be wrong (CD-04).
- **Settled/durable:** partial — once at Night; fractional costs possible (CD-05).
- **Repeatable/economical:** not verifiable.

## Related findings

CD-04, CD-05, CD-07, CD-13.
