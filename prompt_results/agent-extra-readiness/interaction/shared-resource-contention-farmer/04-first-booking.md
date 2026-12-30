# 04 — First booking

**Question.** Does `bookContractor` commit a reservation and deduct crew days from the shared
pool?

## What works

- `hire_contractor` (`src/farmbench/tools/registry/machinery/hire-contractor.ts:231`) is
  registered in the global tool registry (`src/farmbench/tools/registry.ts:190` via
  `machineryToolEntries`, `machinery.ts:641`) and exposes both the immediate path and the
  spec'd future-window (`bookOnly`/`startDay`) path.
- The future-window path writes a `contractor_booking` scheduled item with the locked cost,
  written terms (`contractorSpec`), week index and crew days; the immediate path charges the
  locked cost through the ledger and writes the durable `hire_contractor_crew` marker
  (`hire-contractor.ts:1483`) plus the contractor work order.
- On seed 1, the first immediate `till` hire on F-001 (40 acres) returned `OK` with
  `crewDays: 4`, `ratePerAcre: 2590`, and `get_contractor_market` moved from
  `bookedCrewDays: 4 / availableCrewDays: 9` to `bookedCrewDays: 8 / availableCrewDays: 8`
  (`probe-01`). The first future-window booking returned `OK` with a locked cost and an
  advertised 25% cancellation penalty (`probe-02`, `probe-03`).
- `bookContractor` (`contractor-capacity.ts:382`) remains pure — it validates crew-day
  count, refuses a requested crew-day figure above `contractorAvailableCrewDays`, ignores
  `offeredRateCents` for pricing, and returns the locked booking; persistence is the tool's
  job. It cannot be priced up by an offered rate.
- Booking reserve is bounded: `FOUNDATION_BOUNDS.maxContractorTerms` (32) caps locked
  terms, and the eight-week horizon is enforced in `hire-contractor.ts:540-575`.

## What is broken or missing for an AI agent

1. **The charged rate is not the published market quote.** `bookContractor` sets
   `rateCents = contractorQuotedRateCents(quote.baseRateCents, quote.remainingCapacityPct)`
   (seeded demand only) while `get_contractor_market` / `get_machinery_status` /
   `get_shared_market` publish `quotedRateCents` from the context-adjusted remaining capacity
   (NPC share + own bookings + standing). Probe: market quoted `3930c/acre` for seed 1 `till`
   week 0 while the immediate hire charged `2590c/acre`; after the booking the market quoted
   `4250c/acre`. `tiling` is different: `tilingRatePerAcre`
   (`hire-contractor.ts:186`) charges the adjusted rate, so pricing authority differs by
   service.
2. **The refusal reason on a single-week window is wrong.** The per-week capacity loop
   (`hire-contractor.ts:590-631`) returns `reason: 'multi-week booking window exceeds
   capacity in a later week'` even when `weekCount === 1` (`probe-01`
   `publishedAvailabilityVsGate.result.data`, `probe-02` `contendedBooking.data`).
3. **The booking response reports pre-booking remaining capacity.** In the bookOnly response
   `remainingCapacityPct` is computed from `contractorContext` on the state *before* the new
   item is added (`hire-contractor.ts:809-813`), so the first booking's response says
   `38.46` while the market immediately after says `31.72` (and the value does not include
   the new booking).
4. **The gate and the published availability are not the same authority.** The pre-check
   enforces `contractorAvailableCrewDays` (with NPC share); `bookContractor` does not (see
   stage 3). A caller using the pure engine directly can oversubscribe the published share.

## How to fix

- Choose one rate authority. Either make `bookContractor` take the adjusted quote/`rateCents`
  from the single shared market view, or remove the adjustment from the read surfaces so the
  published `quotedRateCents` is what the ledger charges; special-case `tiling` out only if
  the multiplier is intentional and documented.
- Branch the refusal wording on `weekCount` so single-week refusals name the week and the
  needed/available crew-days.
- Recompute `remainingCapacityPct` in the response from the post-booking state (or omit it
  from the booking response in favour of `availableCrewDaysAfter`).
- Thread `npcBookedSharePct` into `bookContractor` and add a gate test that the first
  booking cannot exceed the published `availableCrewDays`.
