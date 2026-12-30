# Stage 12 — Profit, invariants and repeatability

## Verdict

**Not verifiable** (no fixed-seed 365-day dispatcher run was authorised or
executed). Source-level guard paths and invariants are verified.

## Scope

Reconcile a fixed-seed 365-day season through quote → booking → penalty or
honour → locked cost → seed → stand → NAV, prove pool reseeding and standing/
quote persistence, and prove guard paths fail safely. Report technical support
and economic viability separately.

## Fixed audit context (recorded, not executed)

- Ruleset: `standard`
- Seed: `custom-drilling-audit-2026-12-28`
- Opening scenario: `buildStartingState(catalog)` (opening fleet includes
  `planter_8row`, `row_crop_tractor_150`)
- Horizon: 365 days / 1,460 ticks

## Evidence matrix (source-level invariants and repeatability)

| Aspect | Source | Detail | Evidence |
|---|---|---|---|
| Pool reseeding | `contractor-capacity.ts#contractorPoolCrewDays` (line 162) | Draws include `yearIndex`; the same seed reproduces the same week/year values | source-verified |
| Quote persistence | `contractorWeekQuote` is pure and deterministic from seed/year/week | No mutable market state | source-verified |
| Booking persistence | `state.scheduled` `contractor_booking` + `contractorSpec` | Survives tick; validated by `assertScheduledItems` | source-verified |
| Outstanding booking NAV | `scoring.ts#outstandingObligationsCents` (~line 1683) | Open bookings counted as payables | source-verified |
| Settlement once | `settleDueContractorBookings` notice-id guard + removal from `scheduled` | One debit, +2 once | source-verified |
| Standing persistence | `state.reputation.counterparties['contractor']` | Survives tick/year | source-verified |
| Stand persistence | `field.cropStand` written by crop completion | Survives tick/year | source-verified |
| Guard: price cannot create capacity | `bookContractor` | offered rate ignored | source-verified |
| Guard: 0% capacity | typed `CONTRACTOR_UNAVAILABLE` | no throw on public paths | source-verified |
| Guard: wrong phase | dispatcher `PHASE_NOT_ALLOWED` | — | source-verified |
| Guard: immediate drill | `ENABLING_TOOL_REQUIRED` → `plant_field` | — | source-verified |
| Guard: no seed / cold soil | `INSUFFICIENT_INVENTORY` / `COLD_SEEDBED_ZERO_YIELD` | — | source-verified |
| Guard: fulfilled drill cancellation | **fails** (F-02) | 25% instead of full cost | source-verified |

## Technical support vs economic viability

- **Technical support: partial.** All named guard paths are live and fail
  safely except F-02 (fulfilled booking cancellation) and the missing
  machine-substitution (F-01); the read-surface consistency issues (F-03, F-04,
  F-09) are agent-friction defects.
- **Economic viability: not established.** Source arithmetic proves the
  2800¢/acre base, the 1.5× booked-share multiplier and the 7000¢ ceiling, but
  no 365-day fixed-seed run was executed. Either the 2800¢ reference rate or a
  single seed cannot establish this service's profitability.

## What a fixed-seed probe would need to show

1. Quote `drill` at week 0 (8-week window), pick a week with capacity ≥
   `ceil(field.acres/10)`.
2. Book with `startDay` in that week; assert locked cost =
   `ratePerAcre × field.acres`, no cash movement at booking.
3. Advance to the window, call `plant_field` with `contractorBookingId` and
   enough seed; assert stand exists after completion.
4. At Night assert one `contractor_expense` debit, +2 standing, booking
   removed, invariants pass.
5. Second season: re-quote, reseed-dependent pool differs per `yearIndex`,
   standing persists.
6. Negative controls: cancel before enablement (25%, −3), peak exhaustion
   (`CONTRACTOR_UNAVAILABLE`), wrong-phase call, below-quote offer, immediate
   drill use, no seed, cold soil, external labour off.
