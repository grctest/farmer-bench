# Stage 3 — Custom crews

Can the agent book priced, non-overlapping custom harvest windows and pay a late-cancellation penalty?

## Intended behavior

`lat.md/crop-operations.md#Harvest logistics` says `bookCustomCrew` books a priced non-overlapping window. `lat.md/machinery-labor.md#Contractor capacity` says custom work is capacity-bounded and priced, with `bookContractor`, `contractorQuotedRateCents`, `applyContractorBookings` and `cancellationPenaltyCents`. The persona books custom harvest crews in non-overlapping windows and expects late cancellations to be punished.

## What works now

- `manage_harvest action=crew` is exposed and produces a real state mutation: a 2-day `CREW-X` booking at `startDay: 200` returned `OK` with `id: CREW-0-CREW-X`, cost 90,000¢, and moved cash `10,000,000¢ → 9,910,000¢` with a balanced `contractor_expense` / `cash` ledger posting (`src/farmbench/engine/harvest-logistics.ts:134-172`).
- Non-overlap is enforced: a 201–203 booking after the 200–202 booking returned `SLOT_FULL` via the half-open interval check at `...harvest-logistics.ts:126-133`.
- Record caps (`MAX_CUSTOM_CREWS = 8`) and an insufficient-funds check are enforced (`...harvest-logistics.ts:123`, `:135`).
- The **separate** contractor path is fully functional: `hire_contractor` with a future `startDay` writes a `contractor_booking` scheduled item, capacity-checks via `bookContractor`, and records the 25% cancellation term (`src/farmbench/tools/registry/machinery.ts:1006`, `:1099`). `cancel_contractor_booking` charges the penalty and posts real cash (`...machinery.ts:1359`). Probe: a `combine_harvest` window on F-001 produced a booking id and cancelled cleanly.
- Immediate `hire_contractor` for `combine_harvest` on a mature crop calls `applyCropWorkOrderCompletion` through a synthetic work order, so the contractor actually harvests the field (`...machinery.ts:1152-1193`).

## What is broken or missing now

- **The two crew systems are disconnected.** `manage_harvest crew` uses a flat `CUSTOM_CREW_COST_CENTS_PER_DAY = 45,000` (`src/farmbench/engine/harvest-logistics.ts:13`) and never touches `contractor-capacity.ts`: no seeded pool, no `contractorQuotedRateCents`, no `applyContractorBookings`, no reputation context, no work order, no field effect. The agent believes it hired a harvest crew; the crop is not harvested. The real contractor market lives behind `hire_contractor`, which this strategy does not use.
- **No cancellation action for these crews.** `manage_harvest` dispatches only `cart`, `crew`, `straw`, `status` (`src/farmbench/tools/registry/harvest-logistics.ts:33-108`). There is no `cancel` branch, so `cancellationPenaltyCents` is never applied to a harvest-logistics crew booking. Late cancellation is only punishable through `cancel_contractor_booking` on the separate `hire_contractor` path.
- **Critical validation crash (HL-1).** `bookCustomCrew` rejects `startDay < clock.day` but has no upper bound (`...harvest-logistics.ts:115-122`). Passing `startDay: 400` returned `OK`, then the next tick threw `TypeError: custom crew booking is invalid` from `assertHarvestLogisticsState` because it checks `crew.startDay > 365` (`src/farmbench/engine/state/invariants-extra.ts:832`). Reproduction: `manage_harvest action=crew startDay=400` → `advance_one_day` → crash.
- **Duplicate ids.** The id is `CREW-${clock.yearIndex}-${crewId}` (`...harvest-logistics.ts:152`), so booking the same crew twice in non-overlapping windows produced two records with `id: CREW-0-CREW-X`. No invariant checks id uniqueness.
- **Fractional-day inconsistency.** Overlap uses the raw `days` value (`...harvest-logistics.ts:129`) but cost and the stored record use `Math.floor(days)` (`:134`, `:155`). A 1.9-day booking is priced as 1 day but blocks 1.9 days of the calendar.
- **Alert gap.** `harvestLogisticsAlerts` is documented as covering "overlapping crew windows" (`...harvest-logistics.ts:195`) but only maps cart starvation records; no crew window conflict ever produces an alert.

## Exact fixes

1. Add bounds in `bookCustomCrew` (`src/farmbench/engine/harvest-logistics.ts:115`): require `Number.isInteger(startDay)`, `1 <= startDay <= 365`, and `Number.isInteger(days) && days >= 1`, matching `assertHarvestLogisticsState` at `invariants-extra.ts:826-833`. Use the same normalized `days` for overlap, cost, and the stored record.
2. Make the id unique: `CREW-${clock.yearIndex}-${crewId}-${startDay}` or a sequence suffix, and add an id-uniqueness assertion to `assertHarvestLogisticsState`.
3. Route crew pricing and capacity through the real market: call `contractorWeekQuote`/`bookContractor` for `combine_harvest` inside `bookCustomCrew`, store the quoted rate and `cancellationPenaltyCents` on the booking, and either create/queue a harvest work order or refuse to advertise the booking as "harvest work". This unifies the two systems and makes the persona's crew meaningful.
4. Add a `cancel` action to `harvestLogisticsToolEntries` (`...registry/harvest-logistics.ts`) that removes a crew record and posts `cancellationPenaltyCents(rateCents, days)` to the ledger, mirroring `src/farmbench/tools/registry/machinery.ts#cancel_contractor_booking`.
5. Add crew-overlap alerts to `harvestLogisticsAlerts` (`...harvest-logistics.ts:196`) or drop the misleading doc comment.
