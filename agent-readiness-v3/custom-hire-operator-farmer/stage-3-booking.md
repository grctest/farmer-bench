# Stage 3 — Booking

This stage covers booking capacity through the contractor system: quoted rate, crew-day capacity, standing-adjusted capacity, `hire_contractor`/`cancel_contractor_booking`, and cancellation penalties. The prompt asks the agent to "use contractor tools in reverse" to sell its own capacity; intent is in `lat.md/machinery-labor.md#Contractor capacity` and `lat.md/scheduler.md#Capacity`.

## Intended behavior

- `bookContractor` reserves crew days against a seeded pool, quotes the published rate, and charges a cancellation penalty; capacity and rate should respond to the farm's reputation and prior bookings (`lat.md/machinery-labor.md#Contractor capacity`:45-47).
- A fully booked week returns `CONTRACTOR_UNAVAILABLE` with the next week that has room; money cannot buy crews that do not exist (`src/farmbench/engine/contractor-capacity.ts`:1-9, `#bookContractor`:265).

## What works now

- `bookContractor` now applies both previously-dead helpers through `contractorAdjustedRemainingPct` (`contractor-capacity.ts#contractorAdjustedRemainingPct`:327), which calls `applyContractorBookings` (`:366`) and `reputationAdjustedContractorCapacityPct` (`:385`). The machinery tools pass state-derived `bookedCrewDays` and `contractorScore` via `contractorContext` (`src/farmbench/tools/registry/machinery.ts#contractorContext`:80-89; `bookedCrewDaysForWeek`:64). Probe: booking #1 left 39.39% capacity; booking #2 in the same week saw 33.33% and a higher quoted rate — drawdown is real (F6 FIXED).
- `get_contractor_market` (machinery.ts:758) and the `contractor` block in `get_machinery_status` (:143-179) expose eight weeks of quotes and the next available week. `get_competitors` also publishes a capacity array. All nine `ContractorService` values are listed (`contractor-capacity.ts`:14-23) (F5 FIXED).
- Cancellation is consistent at **25%** everywhere: `CONTRACTOR_CANCELLATION_PCT = 0.25` (`contractor-capacity.ts`:71), `cancellationPenaltyCents` (`:343`), and both tool paths (`machinery.ts#hire_contractor`:1099-1101, `#cancel_contractor_booking`:1339-1405). A future booking holds no cash but appears as a payable (`src/farmbench/engine/finance/obligations-night.ts#PAYABLE_SCHEDULED_KINDS`:47); probe: cancel of a 7,760¢ locked booking collected 1,940¢ (25%) and returned the field id, service and penalty (F17 FIXED).
- Booking ids no longer collide. `hire_contractor` scans existing ids and increments a sequence (`machinery.ts`:1048-1056); probe book `#1`, book `#2`, cancel `#1`, book again → `CONTRACTOR-till-60-1`, `-60-2`, `-60-1` with no surviving-id collision (N1 FIXED).
- `hire_contractor` validates service, field, acres, rate floor (offered rate must cover the quoted market rate) and a max-terms bound; unavailable weeks return `CONTRACTOR_UNAVAILABLE` with `nextAvailableWeek`.

## What is broken or missing now

- **No sell-side "reverse contractor" flow.** There is no `quote_custom_job` or `accept_custom_job` tool (probe: both ABSENT). `hire_contractor` is buyer-side only: it reserves regional capacity for the agent's own fields. The only sell-side primitive is `post_custom_offer` (`finance.ts#post_custom_offer`:1759), which lets the agent list its *own* rate/units; it does not model a neighbour's job with a deadline that the agent can bid on and accept (F9 still-open; F2 PARTIAL).
- **The offer seam is not backed by external demand.** On seed 1 opening there are no `custom_offer:` entries; only `post_custom_offer` writes them. With an empty table, `record_ancillary_income` still falls back to caller `rateCents`/`units` (`finance.ts`:1884-1886), so income remains self-reported unless the agent has posted an offer. Once any offer exists the gate does enforce `offerId`/`NO_OFFER`/`LICENCE_REQUIRED` (`:1823-1883`), but the offer is authored by the same agent that records against it.
- **`get_contractor_rate` is still a calculator** (stage 1) and `get_contractor_market` reports unadjusted quotes while the booking path applies reputation/drawdown (NEW-2): the agent can see a rate it cannot actually book.
- **Future bookings hold no cash at booking time.** The locked cost is only a scheduled payable; the agent could in principle over-book against future cash. There is no up-front escrow or credit check at `hire_contractor` (machinery.ts:929-1103), though `cancel_contractor_booking` does require cash for the penalty (`:1360-1366`).

## Exact fixes

1. Add `quote_custom_job`/`accept_custom_job` (or a `hire_out` action) backed by a seeded neighbour-demand seam: offers should be authored by neighbouring farms with a published rate, units, deadline and licence flag; `record_ancillary_income` should settle only against an accepted job id (F2/F9).
2. Once demand exists, remove the caller rate/units fallback in `finance.ts:1884-1886` and make `offerId` mandatory in the schema so a bare call returns `NO_OFFER` as documented (NEW-5).
3. Make `get_contractor_market` use `contractorAdjustedRemainingPct` with `contractorContext` so read and book paths agree (NEW-2).
4. Add an up-front cash/credit check for a future booking's `lockedCostCents` (or an explicit escrow ledger posting that is released on completion/penalty on cancel) in `hire_contractor` (machinery.ts:1043-1077).
