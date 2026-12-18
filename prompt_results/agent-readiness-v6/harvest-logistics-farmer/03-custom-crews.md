# Stage 3 — Custom crews

**Persona:** harvest-operations coordinator · **Run record:** seed = not run (source-only; no dispatcher probe authorized) · rulesetId = `realism_v1` · opening scenario = `standard` · horizon = 365 days (1,460 ticks).

**Stage verdict: Partially functional.** There are two different crew products. `hire_contractor` is a real capacity-checked booking that settles at Night and can produce field work. `manage_harvest action=crew` is a fixed-price advisory record that posts cash immediately, gates hand harvest, and has no contractor-market, capacity or Night semantics. Both have date/year and lifecycle defects.

## Evidence matrix

| Gate | Status | Evidence class | Source symbols | Notes |
| --- | --- | --- | --- | --- |
| Exposed | Pass | source-verified + committed-artifact | `harvestLogisticsToolEntries`, `hireContractorToolEntry`, `cancel_contractor_booking` entry in `machineryToolEntries`; `docs/reference/tools/field-work-17.json`, `machinery-4.json`, `machinery-5.json` | One registration each. |
| Reachable | Pass for hire; Partial for `manage_harvest crew` | source-verified | `externalLaborAllowed` (`hire_contractor` `available`), no predicate on `manage_harvest` | `hire_contractor` disappears when external labour is disabled; `manage_harvest` stays. The exported `manage_harvest` schema cannot express `startDay`/`days`/`acres` (HLF-04). |
| Executed | Pass | source-verified | `bookCustomCrew`, `hireContractorToolEntry`, `bookContractor`, `settleDueContractorBookings` | Both paths mutate state; the booked path is settled by the Night labour pass. |
| Effective | Partial | source-verified | `handHarvestCrewCovers` (`src/farmbench/tools/registry-work-order-harvest.ts`); `contractorBookingFieldEffect` (`src/farmbench/engine/coop-system.ts`) | Crew booking really gates hand-harvest activation (V33-02 re-verified, not open). But coverage ignores acres (HLF-06), has no year scope (HLF-05), and the crew path bypasses market capacity/standing (HLF-11). Booked contractor work really harvests/sprays/tills at Night. |
| Observable / recoverable | Pass | source-verified | status payload; notices `CONTRACTOR_*`; refusal notices | Crew records are listable; contractor refusals name an enabling tool. Crew bookings have no cancel path. |
| Settled / durable | Partial | source-verified | `bookCustomCrew` ledger; `settleDueContractorBookings`; `settleBookingForfeiture` | Crew path posts immediately. Contractor path posts at due Night, defers, forfeits with 25% + standing −3, and removes the capacity item. |
| Repeatable / economical | Fail for `manage_harvest crew` | source-verified | `MAX_CUSTOM_CREWS` (8) | Eight lifetime bookings and permanent windows; no release. The contractor path is repeatable with capacity and cancellation terms. |

## Complete trace

| Aspect | Trace |
| --- | --- |
| Public tool/action and exact schema | (a) `manage_harvest` action `crew`: exported keys `crew_id`, `crop_id`, `action`/`verb`; `startDay`, `days`, `acres` are handler-read but not exported. (b) `hire_contractor` (machinery, `M/A/E`): exported keys include `service`/`operation`, `field_id`, `acres`, `start_day`, `end_day`, `book_only`, `cancellation_pct`, `rateCentsPerAcre`/`rate`, crop/seed intent keys and many shared migration keys. (c) `cancel_contractor_booking` (`M/A/E`): `booking_id`, `action`/`verb`, `dry_run`. |
| Registration / availability predicate | `harvestLogisticsToolEntries` order 115.1 (no predicate); `hireContractorToolEntry` order 72, `available: externalLaborAllowed`; `cancel_contractor_booking` order 72.5, no predicate. |
| Handler | `harvestLogisticsToolEntries` → `bookCustomCrew`; `hireContractorToolEntry.invoke`; `cancel_contractor_booking` handler in `machinery.ts`. |
| Engine mutation | Crew: appends `CustomCrewBooking` and posts a balanced `contractor_expense`/`cash` ledger entry, updating `finance.cashCents`. Contractor: appends a `contractor_booking` scheduled item (no cash) or, on immediate use, applies the field effect and posts `contractor_expense` (or `structures` for tiling)/`cash`, appends a complete contractor work order, and moves contractor reputation +2. Cancellation/settlement mutate `scheduled`, `ledger`, `finance`, `notices`, `fields` (effect) and reputation. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` → `settleDueContractorBookings`. No Night caller for `manage_harvest crew`. |
| Persisted state and invariants | Crew: `extendedSystems.harvestLogistics.crews` (≤ 8, unique record ids, days ≥ 1, cost ≥ 0, startDay 1..365). Contractor: `state.scheduled` items of kind `contractor_booking`, deferral counters in `programsState.funds['contractor_booking_deferrals:<id>']`, notices, reputation. |
| Observation / alert | Contractor alerts project booked windows, locked cost, cancellation penalty and due dates (`src/farmbench/engine/observe-alerts.ts`). Crew bookings appear only in `manage_harvest status`; no alert exists for an expiring or stale crew window. |
| Ledger / NAV settlement | Crew: immediate `contractor_expense` debit / `cash` credit. Contractor: deferred at Night; cancellation/forfeiture posts 25%; harvest inventory value enters NAV through the harvested lot. |
| Exact source symbols | `bookCustomCrew`, `handHarvestCrewCovers`, `handHarvestLabourRequirementForCrop`, `CUSTOM_CREW_COST_CENTS_PER_DAY`, `MAX_CUSTOM_CREWS`, `hireContractorToolEntry`, `bookContractor`, `contractorWeekQuote`, `reputationAdjustedContractorCapacityPct`, `cancellationPenaltyFromCostCents`, `settleDueContractorBookings`, `settleBookingForfeiture`. |
| Evidence class | source-verified; schemas committed-artifact. |

## Re-derived prior status

**V33-02** ("crew booking gates hand harvest") is **resolved**, as the prompt states: `handHarvestCrewCovers` is called by `createHarvestWorkOrder`, and a missing covering crew returns `QUEUED` with `HAND_HARVEST_CREW_REQUIRED` and `crewEnablingTool: manage_harvest`. It is not re-reported.

New in this re-derivation:

- The gate is checked only at work-order creation. Once activated, a queued harvest can complete after the crew window closes; the window is not re-checked at dispatch or completion.
- The gate checks `crewSize` and a day range only. It never checks the booked acres (HLF-06), and the day range has no year (HLF-05).
- Crew records are never removed, so the overlap check and the coverage check both apply the same day range in every year, and the eight-record cap is lifetime (HLF-05).
- `bookCustomCrew` and `hire_contractor` price the same service from different authorities: one is a flat `45,000` cents/day plus a hand-labour requirement, with no pool or reputation; the other draws a seeded physical pool adjusted by standing (HLF-11).
