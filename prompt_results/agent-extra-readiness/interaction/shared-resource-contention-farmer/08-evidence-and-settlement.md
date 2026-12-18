# Stage 8 — Evidence and settlement

**Question:** Does the fixed-seed probe show bookings bounded by the pool and penalties consistent at settlement, or is exclusivity cosmetic?

## Probe status (explicit)

**Runtime behaviour was NOT re-probed.** The operator forbade tests and test harnesses, and the prompt's fixed-seed `--seed 1` dispatcher probe was skipped. No `bun test`, scoring run, or live model call was executed. Every statement below is static file/symbol evidence from the current tree, with live-caller chains. Any claim about observed runtime numbers is deliberately absent.

## What the code shows at settlement

- **Future bookings are charged once.** `settleDueContractorBookings` (`src/farmbench/engine/coop-system.ts:1138–1309+`) selects `contractor_booking` rows due on the absolute day `yearIndex*365 + day` (1144–1151), dedupes by `NOTICE-CONTRACTOR-BOOKING-<id>` (1154–1155), defers at most three times on insufficient cash (1216–1245), expires stale rows after 7 days with a 25% forfeiture (1162–1187), and settles real field work via `contractorBookingWorkOrder` / `contractorEffect` paths. It is called in the Night domain pass (`lat.md/finance-night.md:55`, `labor-system.ts#runNightDomainPasses`).
- **Forfeiture is uniform and once-keyed.** `settleBookingForfeiture` (`coop-system.ts:740–816`) posts the 25% cash entry or an uncovered obligation keyed `contractor_booking_forfeiture:<id>`, removes the scheduled item, emits one `CONTRACTOR_BOOKING_FORFEITED` notice, and applies -3 standing. All cancellation/lapse paths converge on it (see `07-cancellation-consistency.md`).
- **Enabling-work discipline is live.** A booked drill/plant is fulfilled only by a bound `plant_field` work order (`tools/registry-work-order-planting.ts:274`); unbound or cross-field orders forfeit the penalty without posting full cost. `plant_field`/`spray_field` bookings are disclosed with `enablingApplied` in observation (`observe-views.ts:5496–5503`).
- **Recorded-only bookings are disclosed, not silently charged twice.** `recordedOnlyContractorBookingsForState` (`workforce.ts:1326–1344`) lists bookings with `effectKind: 'recorded_only'`; `get_labor_status` publishes them (`labor.ts:2126`). `RECORDED_ONLY_CONTRACTOR_SERVICES` (`hire-contractor.ts:68–72`) keeps baling/hauling/trucking to cost + standing only; grain moves through delivery tools.
- **Custom-job market also calls `bookContractor` live** (`engine/custom-job-market.ts:154–161` via `customJobFieldEffect`, called from `acceptCustomJob:424–426`), but with a hardcoded seed `'farmbench'` and **no** `bookedCrewDaysForWeek` context — so repeated accepted custom jobs in a week do not contend with each other or with `hire_contractor` bookings. This is a secondary instance of the same missing-drawdown seam (F1) and is worth noting because the prompt's "two enterprises" scenario could be enacted through this tool.

**Live caller chain (settlement):**
Night tick → `runNightDomainPasses` (`labor-system.ts`) → `settleDueContractorBookings` (`coop-system.ts:1138`) → for due rows: `contractorBookingWorkOrder` (`coop-system.ts:854`) + field effect, or `settleBookingForfeiture` (`coop-system.ts:740`) → `contractorBookingCancellationCents` (`coop-system.ts:729`) → `cancellationPenaltyFromCostCents` (`contractor-capacity.ts:496`) → `CONTRACTOR_CANCELLATION_PCT` (`contractor-capacity.ts:123`).

## Verdict on exclusivity

**Partly cosmetic.** The penalty side is genuinely consistent at settlement (one 25% rule across enterprises and lapse paths). The exclusivity side is only partly real:

- Future/`bookOnly` reservations are bounded, accumulated, and settled — genuinely exclusive within a week and service.
- Immediate `hire_contractor` bookings check capacity but write no drawdown (F1), so repeated same-week immediate hires across two enterprises/fields are not bounded, and the post-booking readout does not show them. With no probe run, this conclusion rests on: the sole `contractor_booking` writer being `hire-contractor.ts:645` (future branch) and the immediate branch's success path (1211–1316) containing no such write.
- Next-year bookings are checked against a different year's context (F2).
- The public pool helper (`contractorPoolCrewDays`, F3) and the labour `crewPool` readout (F5) can both show a stale availability to an agent that uses them instead of `get_contractor_market`.

## How to fix / recommended verification (not executed)

- Apply F1, F2, F3, F5 fixes from `findings-and-fixes.md`.
- When permitted, add the prompt's fixed-seed two-enterprise booking/cancellation probe to a scripted baseline: under `--seed 1`, book the same service/week on two fields via `hire_contractor`, reconcile `bookedCrewDays` against `get_contractor_market`'s `poolCrewDays`/`availableCrewDays`, then cancel one booking from each enterprise and assert equal `penaltyCents` for equal locked costs. This was **not** run here.
