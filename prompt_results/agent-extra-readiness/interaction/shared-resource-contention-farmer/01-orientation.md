# Stage 1 — Orientation

The agent should see the shared crew-day pool, booked share, weekly quote, penalty and enabling tools before reserving capacity.

## Intent (docs)

`lat.md/machinery-labor.md#Contractor capacity` describes a shared weekly contractor crew-day pool; `lat.md/scheduler.md#Capacity` describes dispatch capacity.

## Source-verified

- `tools/registry/machinery.ts#contractorMarketView:531-565` (comment `:524-530`) is the single read model shared by `get_machinery_status` and `get_contractor_market`; each row includes `poolCrewDays`, `bookedCrewDays`, `seededBookedCrewDays`, `remainingCapacityPct`, `quotedRateCents`, `index`, `label`, `availableCrewDays` and `enablingTool` (`:558-565`).
- Cancellation terms are published in the booking/cancel tool data: `cancellationPct: CONTRACTOR_CANCELLATION_PCT` and `cancellationPenaltyCents` (`machinery.ts:2467-2469`, `:3099`), and the cancel tool description states the 25% rate (`:3060-3061`).
- `CONTRACTOR_SERVICE_LABELS` and `CONTRACTOR_SERVICE_IDS` are published in `engine/contractor-capacity.ts:31-57` for discovery.

## Verdict

**Works.** Pool, booked share, quotes and penalty are visible before booking; field-coverage docs are not used as crew-day evidence.
