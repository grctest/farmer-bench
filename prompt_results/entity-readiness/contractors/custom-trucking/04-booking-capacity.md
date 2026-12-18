# Stage 4 — Booking, lead time and capacity

Audit record: seed `farmbench-audit-trucking-2026` · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · runtime not re-probed.

Stage question: does the booking path validate the field, phase, acres and crew-day size, scan a bounded horizon, refuse an exhausted week specifically and non-destructively, never let a higher offer create capacity, and persist week/field/acres/service/locked cost with recorded-only semantics?

**Stage result: Partial.** Every documented validation and the anti-offer rule are live and the booking persists correctly. Capacity conservation is not durable: an immediate hire never records its drawdown (TRK-M2) and the booked-share a booking consumes is computed differently by the gate and the readers (TRK-M1). The horizon is 8 weeks, not the 9 weeks named in the audit prompt (TRK-L9).

## Evidence matrix

| Claim | Evidence class | Source symbol | Verdict |
|---|---|---|---|
| Nonexistent `fieldId` is rejected | source-verified | `hire-contractor.ts` (lines 285-288): `UNKNOWN_FIELD` | Pass |
| Phases outside M/A/E are rejected | source-verified | Tool phase `M/A/E` (line 205); dispatcher `PHASE_NOT_ALLOWED` (`runner/dispatcher.ts` 1170-1192) | Pass |
| Acres must be a positive safe integer | source-verified | `hire-contractor.ts` (lines 349-362) | Pass |
| Acres above field acres are refused | source-verified | (lines 363-369): `CAPACITY_EXCEEDED` | Pass |
| Crew days are `max(1, ceil(acres/10))` | source-verified | (lines 501, 715) | Pass |
| A caller-supplied smaller acreage is not honoured | source-verified | (lines 370-372): `const acres = field.acres` | Pass by design (TRK-L8 for the schema mismatch) |
| Booking horizon is bounded to the published window | source-verified | (lines 502-538): `startWeek > currentWeek + 7` refused | Pass for 8 weeks; no 9-week scan exists (TRK-L9) |
| Same-day hire is refused | source-verified | (lines 410-419) | Pass |
| Overlapping same-service/same-field windows are refused | source-verified | (lines 438-469): `WINDOW_OVERLAP` | Pass |
| A caller cannot change the 25% cancellation term | source-verified | (lines 470-485) | Pass |
| A higher offer cannot create capacity or raise the charge | source-verified | `bookContractor` never prices `offeredRateCents` (lines 363-436); handler validates then charges `quotedRatePerAcre` (lines 580-613) | Pass |
| An exhausted week returns a specific, non-destructive refusal | source-verified | `bookContractor` returns `{ok:false, code:'CONTRACTOR_UNAVAILABLE', nextAvailableWeek, remainingCapacityPct}` (lines 418-435); handler returns the same code with a refusal notice and unchanged state (lines 558-579, 726-746) | Pass |
| 0% remaining throws `RangeError CONTRACTOR_UNAVAILABLE` | source-verified | Only `commercial-helpers.ts#contractorRate` throws (lines 20-22); `bookContractor` returns a typed result. All current callers guard the throw (TRK-L6) | Partial (prompt expectation not matched; latent risk) |
| A successful booking persists week/field/acres/service/locked cost/recorded-only | source-verified | `hire-contractor.ts` (lines 641-678) | Pass |
| The capacity a booking consumes is drawn down once and read consistently | source-verified | `bookedCrewDaysForWeek` prorates by window (lines 113-140); immediate hire persists nothing (lines 714-1316) | Fail (TRK-M1, TRK-M2) |
| Booking state shape is validated at the boundary | source-verified | `invariants-extra.ts#assertScheduledItems` (lines 755-775) checks amount/quantity/service/field only | Partial (TRK-L7) |

## Full trace

- **Public tool/action and schema.** `hire_contractor` (`machinery`, action `hire_contractor`, phase `M/A/E`), booked form `startDay`/`bookOnly`; schema keys from `input-schema-fallbacks.json` `tools.hire_contractor` plus `CONTRACTOR_BOOKING_HANDLER_ARG_KEYS` (`input-schema-fallbacks.ts` 1377-1397).
- **Registration and availability predicate.** One entry at order 72; `available: externalLaborAllowed`; registry hides it when external labour is off.
- **Handler.** `hireContractorToolEntry.tool.invoke` booked branch (`hire-contractor.ts` lines 379-713).
- **Engine mutation.** `bookContractor` validates against `contractorWeekQuote` + `contractorContext`; the handler appends the `contractor_booking` scheduled item. No cash at booking.
- **Scheduler/Night caller.** `settleDueContractorBookings` charges the item on its due day; no scheduler binding.
- **Persisted state and invariants.** `ScheduledItemState` with `kind`, `amountCents`, `productId`, `quantity` (crew-days), `supplierId` (field), `effectKind`, `acres`, `weekIndex`, `ratePerAcreCents`, `contractorSpec`; shallowly checked by `assertScheduledItems`.
- **Observation/alert.** Booking appears in `buildObservationTail` with `weekIndex`, `fieldId`, `crewDays`, `ratePerAcre`, `quotedRatePerAcre`, `lockedCostCents`, `recordedOnly`, `nextEnablingTool`, `remainingCapacityPct`, `cancellationPenaltyCents` (observe-views.ts 5431-5505); deadline alerts for till/bale/plant (`observe-alerts.ts` 2901-2976).
- **Ledger/NAV settlement.** No posting at booking; the locked cost is counted as a NAV obligation (`scoring.ts` 1565-1575); one posting at settlement or 25% at forfeiture.
- **Exact source symbols.** `bookContractor`, `contractorContext`, `bookedCrewDaysForWeek`, `hireContractorToolEntry`, `nextAvailableWeekForService`, `settleDueContractorBookings`.
- **Evidence class.** source-verified. No runtime probe.

## Stage findings

- **TRK-M1 (Medium)** — booked-share readers disagree on which week a booking consumes (prorated window vs whole quantity at `weekIndex` vs whole quantity at `dueDay` week).
- **TRK-M2 (Medium)** — immediate hire never persists its crew-day drawdown.
- **TRK-L2 (Low)** — `ScheduledItemState.contractorSpec` omits the persisted `startDay`.
- **TRK-L6 (Low)** — `contractorRate` throws at 0% remaining; current callers guard.
- **TRK-L7 (Low)** — booking invariants do not validate `contractorSpec`, `dueDay` bounds or `rate × acres = amount`.
- **TRK-L8 (Low)** — `acres` is advertised and validated but a smaller request is silently replaced by whole-field acres.
- **TRK-L9 (Low)** — the documented 9-week scan does not exist; the source horizon is 8 weeks.

## Stage verdict

The booking contract (field, phase, integer acres, 8-week horizon, overlap, fixed 25% term, quote floor, offer-cannot-buy-capacity, specific refusal, recorded-only persistence) is implemented. The crew-day drawdown is not a single durable fact, which is the substantive gap.
