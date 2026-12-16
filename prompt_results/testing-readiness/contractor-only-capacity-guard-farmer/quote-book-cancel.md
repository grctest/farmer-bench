# Quote, book, and cancel

Docs: `lat.md/machinery-labor.md#Contractor capacity`, `#Commerce and friction`; `lat.md/finance.md#Credit and debt`.
Source: `src/farmbench/engine/contractor-capacity.ts`, `src/farmbench/tools/registry/machinery/hire-contractor.ts`, `src/farmbench/tools/registry/machinery.ts#cancel_contractor_booking`, `src/farmbench/tools/registry/markets.ts#get_contractor_rate`.

## Observed (source-verified)

### Pool and quote

- `CONTRACTOR_SERVICE_IDS` is a closed service set with labels (`CONTRACTOR_SERVICE_LABELS`) and per-service enabling tools.
- `BASE_POOL_CREW_DAYS` is per service (24 combining, 40 spraying, 60 hauling, 12 tiling per `lat.md/machinery-labor.md`), varied 0.85-1.15 by a seeded weekly draw in `contractorPoolCrewDays`, around `PEAK_WEEK` and `SEASON_SPREAD_WEEKS = 3`.
- `contractorQuotedRateCents` + `regionalContractorIndex` raise the rate as the pool empties, toward `CONTRACTOR_RATE_CEILING_MULTIPLE` (2.5x).
- `get_contractor_rate` is a read-only `markets` tool (phase `*`) that returns the state-derived rate and refuses unknown services with `UNKNOWN_SERVICE`; caller prices are ignored.

### Booking

- `bookContractor` (contractor-capacity.ts:363) reserves crew days. When capacity is zero it returns `CONTRACTOR_UNAVAILABLE` with a `nextAvailableWeek` verified by `nextWeekWithCapacityFor` to actually absorb the requested crew-days.
- `hire_contractor` (hire-contractor.ts:192+) checks capacity, quotes the rate, refuses caller offers below the quote (a higher offer is echoed as discarded), charges `ratePerAcre x acres`, posts `contractor_expense`/`cash`, and applies the field effect for harvest/spray/till/tiling immediately through the same engine handlers as owned-machine work.
- `plant`/`drill` immediate use is rejected; the agent must book a future window then call `plant_field` with the booking id and seed.
- Hauling/trucking are recorded-only: they book crew-days, debit one locked cost and move no grain.

### Cancellation

`cancel_contractor_booking` (machinery.ts:1994) finds a `contractor_booking` scheduled item, refuses unknown ids with `UNKNOWN_BOOKING`, and charges `cancellationPenaltyFromCostCents(lockedCostCents)` - `CONTRACTOR_CANCELLATION_PCT = 0.25` of the locked cost - then frees the capacity.

## Verdict

**Guarded**: capacity, quote and cancellation are state-derived and once-priced; a caller cannot buy capacity with a higher offer.
