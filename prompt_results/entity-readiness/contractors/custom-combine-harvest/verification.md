# Verification - custom combine harvest

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/contractor-capacity.ts`: `CONTRACTOR_SERVICE_IDS` (9 services), `BASE_RATE_CENTS.combine_harvest = 3500`, `PEAK_WEEK = 30`, `SEASON_SPREAD_WEEKS = 3`, `BASE_POOL_CREW_DAYS = 24`, `CONTRACTOR_CANCELLATION_PCT = 0.25`, and the quote/booking helpers (`contractorPoolCrewDays`, `contractorBookedShare`, `contractorRemainingCapacityPct`, `contractorQuotedRateCents`, `nextWeekWithCapacity`, `contractorWeekQuote`, `bookContractor`, `contractorAdjustedRemainingPct`, `cancellationPenaltyCents`).
- `bookContractor` caps available crew-days at the physical free pool so standing cannot create capacity.
- `src/farmbench/tools/registry/machinery/hire-contractor.ts`: `CROP_NOT_MATURE` gate (line ~832), header selection (line ~854 onward), `WO-CONTRACTOR-HARVEST` (949), `applyCropWorkOrderCompletion` (970), `postLedgerEntry` (1085), contractor order with `machineId: 'CONTRACTOR'`.

## Not verified

- Runtime dispatch and the exact reputation deltas (+2/-3) in the handler.
- Whether a `RangeError` is thrown for `CONTRACTOR_UNAVAILABLE` at the tool boundary (CT-N1).
- The two work-order id forms (CT-N2).
- Any economic outcome (no probe).
- The session filesystem intermittently returned I/O errors; retries succeeded where results are cited.
