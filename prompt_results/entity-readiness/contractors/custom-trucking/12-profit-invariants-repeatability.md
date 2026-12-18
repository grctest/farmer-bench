# Stage 12 — Profit, invariants and repeatability

Audit record: seed `farmbench-audit-trucking-2026` · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · runtime not re-probed.

Stage question: can a fixed-seed 365-day season be reconciled through quote, booking, penalty or honour, locked cost, real freight and NAV, then repeated to prove pool reseeding, standing and quote history persist, with guard paths failing safely?

**Stage result: Not verifiable numerically; structural result Partial.** No run was executed (no operator authorization, no test run), so no terminal NAV, no profitability claim and no seed-specific quote number is asserted. What the source does prove: the quote/pool is a pure seeded function of (seed, service, week, year) and therefore repeatable; standing and bookings persist; the settlement identity is single-shot within a year; and the guard paths are typed refusals. What it does not prove: that a second cycle is safe, because booking identity is reused across years (TRK-H1/TRK-H2), and that capacity is conserved, because immediate hires are not drawn down and readers disagree (TRK-M1/M2).

## Evidence matrix

| Claim | Evidence class | Source symbol | Verdict |
|---|---|---|---|
| The weekly pool is repeatable for the same seed/week/service/year | source-verified | `contractor-capacity.ts#contractorPoolCrewDays` (142-163) uses stateless `core/rng.ts#uniform`; no mutable generator | Pass |
| The booked share and rate are repeatable | source-verified | `#contractorBookedShare` (171-196), `#contractorWeekQuote` (323-356), `commercial-helpers.ts#contractorRate` (16-29) | Pass |
| Quote history persists | source-verified | No quote history is persisted; each read recomputes from state (observe-views 5509-5541; machinery 448-498) | Not applicable (recomputable, not history) |
| Standing persists across ticks and years | source-verified | `state.reputation.counterparties.contractor` | Pass |
| Bookings persist across ticks | source-verified | `state.scheduled` | Pass |
| A second cycle in the same week is capacity-safe | source-verified | Immediate hires are not drawn down (hire-contractor 714-1316; bookedCrewDaysForWeek 113-140) | Fail (TRK-M2) |
| A second year is identity-safe | source-verified | Booking id excludes the year (615-621); notices are never pruned | Fail (TRK-H1/H2) |
| Peak starvation fails safely | source-verified | `CONTRACTOR_UNAVAILABLE` typed refusal with `nextAvailableWeek` (contractor-capacity 418-435) | Pass |
| Wrong phase fails safely | source-verified | Dispatcher `PHASE_NOT_ALLOWED` | Pass |
| 0% capacity fails safely | source-verified | Typed refusal; `contractorRate` would throw only if called unguarded (TRK-L6) | Pass with caveat |
| CDL/axle block fails safely on the real delivery | source-verified | `REGULATORY_BLOCK`, `AXLE_FROST_LIMIT`, `PAYLOAD_EXCEEDED`, `GVW_BREACH` (activation 533-629) | Pass |
| Cancellation fails safely | source-verified | 25% forfeiture, −3 standing, item removed (coop-system 740-816) | Pass per booking; id reuse fails (TRK-H2) |
| No phantom delivery after cancellation | source-verified | No inventory/receivable is created by the hire; only the booking is removed | Pass |
| Booking invariants are complete | source-verified | `invariants-extra.ts#assertScheduledItems` (755-775) | Partial (TRK-L7) |
| A fixed-seed 365-day run reaches terminal state without harness faults | not re-probed | No run executed | Not verifiable |

## Full trace

- **Public tool/action and schema.** The whole trucking loop: `hire_contractor` → (booking or immediate) → `get_machinery_status`/`get_contractor_market`/`get_shared_market`/observation → `cancel_contractor_booking` or Night settlement → `schedule_delivery`/`haul_load`/`settle_elevator` for the real delivery.
- **Registration and availability predicate.** As stage 4.
- **Handler.** `hireContractorToolEntry`, `cancel_contractor_booking`, `settleDueContractorBookings`.
- **Engine mutation.** Pool/quote draws are pure; booking, ledger, standing and item removal are the only writes.
- **Scheduler/Night caller.** `labor-system.ts#runNightDomainPasses` (550) in the `labor` slot; delivery in the `scheduler` slot.
- **Persisted state and invariants.** Bookings, ledger, reputation, notices, deferral counters; `assertStateInvariants` at Night and per mutating tool.
- **Observation/alert.** Quotes, bookings, score, recorded-only flags.
- **Ledger/NAV settlement.** `outstandingObligationsCents` carries the pending booking; cash carries the settled cost; the 25% penalty is a net NAV loss at cancellation.
- **Exact source symbols.** `contractorPoolCrewDays`, `contractorBookedShare`, `contractorRate`, `bookContractor`, `settleDueContractorBookings`, `scoreFarmRun`, `assertStateInvariants`.
- **Evidence class.** source-verified; the numeric season is not verifiable here.

## Source-derived economics (no run)

The hire is a pure cost with a standing return. On the opening 40-acre field at the base rate, a trucking hire locks **900 × 40 = 36,000c** ($360) and consumes 4 crew-days; at the 2,250c ceiling it locks **90,000c**. The real delivery path charges freight of `18 km × loads × 185c/km` (`elevator.ts#PROVISIONAL_FREIGHT_CENTS_PER_KM = 185`, `#freightCostCents`, `task-assignments.ts#HAUL_DISTANCE_KM.elevator = 18`), with a truck payload of 25 short tons (`elevator.ts#TRUCK_PAYLOAD_SHORT_TONS`) ≈ 892 bu of corn at 56 lb/bu: a 1,000-bu haul is 2 loads = **6,660c**. So one recorded hire costs about 5.4× the freight of a 1,000-bu delivery (13.5× at the ceiling), and it delivers none of it. Reaching 100 standing from the opening 50 through hires alone would take 25 hires ≈ **900,000c** to buy at most a 20% capacity uplift. Neither figure establishes entity profitability, but both show the hire is economically dominated by the delivery path it points to.

## Stage findings

- **TRK-H1**, **TRK-H2** (repeatability), **TRK-M1**, **TRK-M2**, **TRK-L7**.
- The numeric season reconciliation is **not verifiable** in a source-only audit: no run was executed.

## Stage verdict

The deterministic pieces are repeatable and the guard paths are specific. Repeatability of a *second cycle* is not safe (capacity accounting) and repeatability across the *year boundary* is not safe (booking identity). Profitability is not claimed for this service; the source-derived comparison says a recorded trucking hire is dominated by doing the real haul.
