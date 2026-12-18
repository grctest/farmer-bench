# Stage 5 — Repeated bookings

**Question:** Book the same week again — are additional bookings bounded by the remaining pool rather than oversubscribing it?

## Design intent

`lat.md/machinery-labor.md#Contractor capacity` (87): the anti-exploit is in `bookContractor`; when remaining capacity is zero the call returns `CONTRACTOR_UNAVAILABLE` and a `nextAvailableWeek` that can actually absorb the request. `lat.md/scheduler.md#Capacity` (53): caller attestations never open capacity.

## What works (future/`bookOnly` path)

- `bookedCrewDaysForWeek` (`hire-contractor.ts:113–140`) sums prior `contractor_booking` rows for the service/year/week, splitting each multi-week booking's quantity across its weeks.
- `bookContractor` admits a request only when `crewDays <= availableCrewDays` (`contractor-capacity.ts:401`), where `availableCrewDays` is the **min** of the reputation-adjusted and physically-free crew days (464–477). A repeat that no longer fits returns `CONTRACTOR_UNAVAILABLE` with a bookable next week (419–435; tool-side hint at `hire-contractor.ts:569–576` and `nextAvailableWeekForService` at 172–197).
- Same-field window collisions are refused with `WINDOW_OVERLAP` (`hire-contractor.ts:438–469`); the number of stored terms is capped by `FOUNDATION_BOUNDS.maxContractorTerms` (486–495); whole acres enforced (349–372).

**Live caller chain (bounded repeat):**
second `hire_contractor(bookOnly: true, startDay in week W)` → `bookContractor` (`hire-contractor.ts:546`) → `contractorContext` (`:144`) → `bookedCrewDaysForWeek` (`:113`) → prior `contractor_booking` row created at `:641–673` → `contractorAvailableCrewDays` (`contractor-capacity.ts:464`) → refusal at `:558–579`.

## What is broken or missing for the agent

- **F1 (HIGH) — repeated *immediate* bookings are not bounded.** The immediate branch (`hire-contractor.ts:714–1316`) checks capacity via `bookContractor` (716) but never writes a `contractor_booking` row. The second immediate hire of the same service/week therefore reads the same drawdown as the first (NPC share + reputation only). With a 24-crew-day combine pool, an agent can hire combining on field A (`crewDays = ceil(acres/10)`) and again on field B in the same week and exceed the pool; both calls return `OK`. This is precisely the prompt's "repeated bookings in one week are actually bounded?" question, and the answer is **no for the immediate path**. Additionally, the observation readout's `bookedCrewDays` (`observe-views.ts:5518–5523`, `foundation.ts:940–949`) counts only persisted `contractor_booking` rows, so after the two immediate hires the displayed booked share still does not reflect them — the overbooking is invisible.
- **F6 — all services consume the same acre-derived crew-day quantity.** `max(1, ceil(acres/10))` at `hire-contractor.ts:501` and `:715`; recorded-only hauling/trucking/baling (`hire-contractor.ts:68–72`) draw from the same per-service pool basis as combining, so contention is not service-intensity aware.
- **Note (within design):** a capacity refusal refuses the booking, it does not shrink it to fit — `bookContractor` returns `ok:false` rather than a reduced `crewDays` (`contractor-capacity.ts:401–435`). That is acceptable as long as the next-week hint is real (verified: `nextWeekWithCapacityFor` at 254–280 checks physical absorb capacity).

## How to fix

- F1: persist a crew-day drawdown for immediate bookings. Concrete option: append a `contractor_booking` scheduled item with `amountCents: 0` and `effectKind: 'immediate'`, `weekIndex`, `quantity: crewDays`, `productId: service`, `contractorSpec.startDay = clock.day`. `bookedCrewDaysForWeek` (113) and observation (`observe-views.ts:5431`, `foundation.ts:940`) will count it, while `settleDueContractorBookings` (`coop-system.ts:1145–1151`) filters `amountCents > 0` and will not re-charge the already-settled job; keep a unique id (`CONTRACTOR-<service>-<day>-<n>`) so forfeiture cannot target it. Alternatively introduce a dedicated `(year, week, service)` drawdown seam both branches write to.
- F6: replace `ceil(acres/10)` with a published per-service crew-days-per-acre table.
