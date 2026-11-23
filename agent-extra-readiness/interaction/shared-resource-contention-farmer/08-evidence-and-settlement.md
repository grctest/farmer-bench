# Stage 8 — Evidence and settlement

## Question

Across the fixed `--seed 1` season view, does the probe show bookings genuinely bounded by the pool and penalties consistent at settlement — or is the exclusivity cosmetic?

## Intended contract (docs)

`lat.md/simulation.md#Phase clock` (7–11) and `#Tick ordering` (13–17) require every phase to advance through the canonical tick set and settle at Night. `lat.md/finance.md#Night settlement` (13–17) says Night finance runs ordered subsystems whose order is hash order. `lat.md/design-decisions.md#Evidence over claims` (37–41) requires publication evidence to be collected, not asserted. `lat.md/invariants.md#Invariant hub` (7–11) requires state checks on every tick.

## What works

- **Spec'd booking path: real, state-derived bounds.** B1/B2/B3 drew 1/2/3 of the 11-day tiling-W2 pool with falling availability (100 → 90.91 → 81.82), and a 4-day request was rejected once only 3 days remained. This is a genuine mutual-exclusion check, not a cosmetic notice (`bookContractor:283-300`).
- **Independent weeks, and both enterprises charged at cancellation.** W2 and W4 tracked separately (stage 6); cancelling a tiling and a combine booking posted balanced `contractor_expense`/`cash` entries and changed cash by exactly 25% of locked cost (stage 7).
- **The pure helpers are internally consistent.** `contractorPoolCrewDays`, `contractorWeekQuote`, `contractorAdjustedRemainingPct`, `applyContractorBookings`, `reputationAdjustedContractorCapacityPct`, `nextWeekWithCapacity`, `cancellationPenaltyCents`, `contractorQuotedRateCents`, `contractorBaseRateCents`, `contractorRate`, `nextWeekWithCapacity`, `contractorBookedShare`, `contractorRemainingCapacityPct`, `regionalContractorIndex` and `contractorWeekQuote` all have live production callers (`contractor-capacity.ts`, `machinery.ts`, `markets.ts`, `advanced-systems.ts`); only the `contractorCancellationPenaltyCents` alias is unreferenced. `bookCustomCrew` (`harvest-logistics.ts:107`) is live through `src/farmbench/tools/registry/harvest-logistics.ts:52-69`, though it is a separate priced custom-crew seam and does not touch the contractor pool.

## What is broken or missing for an AI agent

- **Exclusivity is cosmetic on the immediate path.** Four 4-crew-day immediate `combine_harvest` hires were all accepted with `drawn` unchanged and market availability still 100% (stage 5). The agent can consume unlimited contractor capacity through the same tool by omitting `startDay`.
- **The agent's visible evidence contradicts the booking engine.** `get_contractor_market` and `get_competitors` keep reporting `bookedCrewDays: 0` / `remainingCapacityPct: 100` after bookings (stage 2), and `get_contractor_market`'s `nextWeekWithCapacity` stayed `0` after week-2 exhaustion (probe 3). The booking engine's `nextAvailableWeek: 2` also points at the rejected week (stage 5). There is no single agent-visible number that reconciles booked crew days against the pool.
- **Settlement never closes an unused booking.** Probe 4 booked a dueDay-15 window at day 1 (no ledger, no cash movement), slept to day 26, and found the booking still scheduled with quantity 4, zero contractor/cancellation ledger postings, and the pool still drawn (adjusted 63.64%). The claimed 25% unused penalty never fires and the capacity is permanently blocked. `contractor_booking` is only enumerated in `obligations-night.ts#PAYABLE_SCHEDULED_KINDS:46-50`, a read-only payable wall.
- **The observation never surfaces the pool or penalty.** `buildObservation` (`observe.ts:1150-1162`) exposes only booking ids and `npcContractorCapacityPct: 0` at seed 1 day 1; no contractor opportunity was present (stage 1). An agent cannot budget contractor capacity from its status view alone.
- **No dedicated regression covers the cross-enterprise claim.** Existing tests cover the pure quoted-rate ceiling (`tests/unit/engine/contractor-transaction-wellbeing-network.test.ts:65-95`), a single spec'd booking/penalty (`tests/unit/tools/machinery-labour-configuration.test.ts:777-801`), and read-only market/cancellation rate (`tests/unit/engine/p1-enterprise-arbitration.test.ts:209-224`), but none repeats immediate hires in one week or sleeps past a booking, which is exactly where the guarantee breaks.

## Fix (settlement-level, ordered)

1. Persist shared pool state keyed by week (and service only if per-service pools are intended); write it for both spec'd and immediate bookings; expire at `endDay`.
2. Add a Night settlement subsystem in `src/farmbench/engine/finance/` that charges the published 25% penalty for unused/cancelled windows and releases their days, using `cancellationPenaltyFromCostCents` so the rate cannot diverge.
3. Make `get_contractor_market`, `get_competitors`, `get_machinery_status`, and `buildObservation` derive availability from that one pool helper; recompute `nextAvailableWeek` from adjusted quotes.
4. Add `--seed 1` regressions: (a) N immediate hires in a week must reject at the pool boundary; (b) a booking slept past its window must post a penalty and free capacity; (c) market, status, and booking results must report the same remaining percentage after each booking.
5. Update `lat.md/machinery-labor.md#Contractor capacity` with the exact pool scope, the uniform-penalty rule, and which helper is authoritative, so the documented contract can be checked against these probes.

## Evidence citations

`src/farmbench/engine/contractor-capacity.ts#bookContractor:265-318`, `#CONTRACTOR_CANCELLATION_PCT:71`; `src/farmbench/tools/registry/machinery.ts#hire_contractor:934-1342`, `#get_contractor_market:763-802`, `#cancel_contractor_booking:1346-1423`; `src/farmbench/engine/observe.ts#buildObservation:1150-1162`; `src/farmbench/engine/finance/obligations-night.ts:46-50`; `src/farmbench/tools/registry/harvest-logistics.ts:52-69`; `--seed 1` probe fields `oversubscribe`, `immediate`, `marketAfterExhaustion`, `probe4.afterSleep`, `cancellations`.
