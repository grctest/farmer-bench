# Stage 3 — Custom crews (harvest-logistics farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Fully functional by source.**

`manage_harvest action=crew` posts a fixed cost and a non-overlapping window; the recorded crew now gates hand-harvest work-order activation (V33-02 fixed). `hire_contractor` uses the regional contractor market with `startDay`/`bookOnly`.

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `manage_harvest action=crew` (M/A/E) | `harvest-logistics.ts#bookCustomCrew:117` | source-verified |
| `hire_contractor` / `cancel_contractor_booking` (M/A/E) | `machinery.ts#machineryToolEntries` | source-verified |
| Crew production consumer | `registry-work-order-harvest.ts#handHarvestCrewCovers:48-60,485-509` | source-verified |
| Contractor market / Night | `contractor-capacity.ts#bookContractor:352`; `coop-system.ts#settleDueContractorBookings:886` | source-verified |

## Complete trace

- **Public tool/action & schema:** crew action M/A/E; hire/cancel M/A/E with `startDay`/`bookOnly`.
- **Registration & availability:** `harvest-logistics.ts`/`machinery.ts`; gated by cash/capacity.
- **Handler:** `bookCustomCrew` checks window overlap, charges `contractor_expense` and writes `CustomCrewBooking`.
- **Engine mutation:** booking record and ledger charge persist.
- **Scheduler/Night caller:** `handHarvestCrewCovers` gates hand-harvest work orders (`:485-509`); `settleDueContractorBookings` settles the separate hire path at Night.
- **Persisted state/invariants:** unique booking IDs; bounded date/year windows.
- **Observation/alert:** uncovered hand-harvest returns `QUEUED` with `HAND_HARVEST_CREW_REQUIRED` and enabling tools.
- **Ledger/NAV settlement:** cost posts once; cancellation penalty once.
- **Exact source symbols:** `harvest-logistics.ts#bookCustomCrew`, `registry-work-order-harvest.ts#handHarvestCrewCovers`, `contractor-capacity.ts#bookContractor`.

**No new finding.** Prior dead-path gap is fixed for hand-harvest; machine-harvest crew bookings remain advisory-only (residual, not counted).
