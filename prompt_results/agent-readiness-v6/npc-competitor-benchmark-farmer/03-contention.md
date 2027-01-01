# Stage 3 — Contention

Do NPC units genuinely shrink the agent's shared elevator slots, contractor
capacity and shared market basis?

## Outcome

**Partially functional (source-verified).**

- **Elevator slots: enforced.** `competitorQueueBuForDay` subtracts the pooled
  NPC queue from the shared receiving band in the booking gate, the haul and
  settlement queue-cost helpers, and the per-destination capacity readout.
- **Contractor capacity: published but not enforced on the immediate booking
  path (NPC-01 / F109-01, still open).** `get_contractor_market`,
  `get_shared_market` and `get_competitors` all publish the NPC-share-reduced
  quote, and the future-window (`bookOnly`/`startDay`) path pre-checks
  `contractorAvailableCrewDays` with the share; but `bookContractor` — the
  function the immediate `hire_contractor` path and `custom_job_market` call —
  never applies `npcBookedSharePct`, so an immediate booking is accepted up to
  full farm-only capacity.
- **Shared basis: projection only (NPC-04, Low).** `clearSharedMarket` and
  `competitorMarketReturnBps` exist, but no market settlement consumer reads
  NPC supply; NPCs respond to the farm-visible market price, not the reverse.

## Evidence matrix

| Field | Detail |
|---|---|
| Public tool / action | `schedule_delivery` / `scheduleHaulBooking` (elevator gate), `settle_elevator`, `haul_load`, `get_elevator_matrix`, `get_shared_market`, `get_contractor_market`, `get_competitors`, `hire_contractor`, `accept_custom_job` |
| Registration / availability predicate | Logistics tools: `phase: '*'`; `schedule_delivery` and `get_elevator_matrix` are in `logisticsToolEntries`; `get_shared_market`/`get_elevator_slots` in `foundationToolEntries`; `get_competitors` in `advancedSystemsToolEntries`; `hire_contractor` in the machinery registry (immediate path requires a field, `bookOnly`/`startDay` for windows) |
| Handler | `logistics.ts#scheduleDelivery`, `settleElevator`, `haulLoad`, `getElevatorMatrix`; `machinery/hire-contractor.ts#hireContractor`; `foundation.ts#sharedMarketReport`; `advanced-systems.ts#competitorsTool` |
| Engine mutation | Booking gates compare `bookedDeliveryBu + competitorQueueBuForDay + bushels` with `receivingCapacityBu`; the elevator slot mirror is written by `mirrorFarmDeliveryToSlot`; `bookContractor` mutates nothing on refusal and returns a locked booking on success |
| Exact symbols | `competitor-arena.ts#competitorQueueBuForAbsoluteDay` (ignores the day argument; the roster is a calendar fact), `competitorElevatorQueueUnits`, `npcCapacityOccupancyRatio`, `npcContractorSharePct`; `logistics.ts#competitorQueueBuForDay`, `remainingReceivingBu`, `unifiedReceivingQueue`; `contractor-capacity.ts#contractorAdjustedRemainingPct`, `contractorAvailableCrewDays`, `bookContractor` (its internal `contextForWeek`); `runner/competitors.ts#shareArenaCapacity`, `clearSharedMarket` |
| Scheduler / Night caller | None for the gate: contention is evaluated synchronously inside each tool call. The Night scheduler processes the resulting `scheduled`/work-order rows. |
| Persisted state and invariants | The gate is read-only; accepted deliveries add `scheduled` rows and mirror `farmBookedUnits` into `state.competitors.elevatorSlots`. `assertCompetitors` caps `farmBookedUnits` only at `capacityUnits`, not `capacityUnits - bookedUnits` (the mirror write clamps it; the invariant does not). |
| Observation / alert | `SLOT_FULL` (`dest`, `bushels`, `booked`, `farmBookedBu`, `npcBookedBu`, `capacityBu`) from the booking gate; `get_elevator_matrix` per-buyer `remainingCapacityBu`; observation `elevator` slice with `availableUnits`, `bookedUnitsByOwner`, `queueWaitDays` |
| Ledger / NAV settlement | Elevator settlement prices `queueIdleCostCents` from the unified queue that includes NPC stock; terminal NAV receives `npcCapacityNavAdjustmentForArena` (stage 5). Contractor cash is only booked on a successful `hire_contractor`. |
| Evidence class | `source-verified` |

## Elevator contention — trace

1. **Pool**: `competitorElevatorQueueUnits` = min(5000 − floor(5000/5), 6000)
   = **4000** bu/day on the `elevator` and `spot_elevator` receiving bands
   (`SHARED_ELEVATOR_RECEIVING_KEYS`); processor, co-op, feed-mill, hub and CSA
   bands get 0.
2. **Gate**: `scheduleDelivery` (`logistics.ts` ~line 732) computes
   `booked = bookedDeliveryBu(...)`, `npcBooked = competitorQueueBuForDay(state, dueDay, bookingDest)`,
   `capacityBu = receivingCapacityBu(...)`, and returns `SLOT_FULL` when
   `booked + npcBooked + bushels > capacityBu`. `remainingReceivingBu`
   (matrix) uses the same three terms. The same three-term check is repeated in
   `scheduleHaulBooking`.
3. **Mirror**: accepted `schedule_delivery` writes `farmBookedUnits` into the
   matching `SLOT-<year>-<day>` slot and re-clamps to `capacity - booked`.
4. **Observation**: the `elevator` slice in `observe-views.ts` exposes
   `availableUnits = capacity - bookedUnits - farmBookedUnits` (1000 bu on the
   shared band with today's catalog) plus per-owner rows.
5. **Calendar fact**: `competitorQueueBuForAbsoluteDay` ignores the day and
   returns the roster queue for every day, so a booking for `day + 10` sees the
   same occupancy as today (NP-04).
6. **Settlement**: `unifiedReceivingQueue` includes `npcBookedBu` in the queue
   wait hours and idle cost used by `settle_elevator`, `haul_load` and
   `get_elevator_matrix`.

Verdict on this sub-stream: **effective**.

## Contractor contention — trace (F109-01 / NPC-01, open)

1. **Published number**: `npcContractorSharePct(arena, farmBasePct)` =
   round(120 / (120 + 100) × 10 000) / 100 = **54.55%** on the shipped catalog
   (`get_competitors`, `get_shared_market`, `get_contractor_market`).
2. **Published quote**: `contractorAdjustedRemainingPct(quote, { ..., npcBookedSharePct })`
   multiplies the standing-adjusted remainder by `(1 - npcShare/100)`, e.g.
   0.4545× for the shipped arena.
3. **Future-window gate**: in `hire-contractor.ts` (`bookOnly || startDayRaw !== undefined`),
   the per-week pre-check calls
   `contractorAvailableCrewDays(weekQuote, contractorContext(state, service, week, ...))`;
   `contractorContext` passes `npcBookedSharePct`, so the window gate **does**
   enforce the share.
4. **Immediate gate — broken**: the immediate path calls
   `bookContractor({ ..., ...contractorContext(state, service, weekIndex) })`.
   `contractorContext` returns `npcBookedSharePct`, but `bookContractor`'s
   `contextForWeek` builds `{ bookedCrewDays, contractorScore }` only, and its
   option type has no `npcBookedSharePct`. The spread is accepted by the object
   literal and silently dropped. `bookContractor` therefore accepts an immediate
   booking sized against farm-only capacity, contradicting the published quote.
5. **Second consumer**: `custom_job-market.ts#customJobFieldEffect` calls
   `bookContractor` with only `contractorScore` — the same omission.
6. **Observation split**: `observe-views.ts` contractor quote strips
   (`quoteWeeksFor`, `sprayingWeeks`, `harvestWeeks` …) call
   `contractorAdjustedRemainingPct` with `bookedCrewDays` and `contractorScore`
   only, omitting `npcBookedSharePct`; the observation therefore shows more
   free capacity than `get_contractor_market` for the same week.
7. **Runner share helper**: `shareArenaCapacity` (`runner/competitors.ts`) has
   exactly one production caller (`get_competitors`). The booking surfaces use
   the engine's `npcContractorSharePct`, so the same split is computed twice and
   is only safe while the two formulas agree.

Verdict on this sub-stream: **not effective** (published, not applied at the
immediate booking gate).

## Shared basis — trace (NPC-04, Low)

`runner/competitors.ts#clearSharedMarket` computes `totalNpcSupplyBu`,
`localBasisCents` and `priceCents` and returns `projection: true`. Its only
production caller is `get_competitors` (via `advancedSystemsToolEntries`). The
engine market system (`market-system.ts`, `markets.ts`) contains no competitor
term and no NPC supply; the *actual* basis is unchanged by the arena. Likewise
`competitorMarketReturnBps` reads the farm-visible market, so the coupling is
one-way (NPC NAV follows market price; price does not follow NPC supply).

## Gate check

| Gate | Result |
|---|---|
| Effective | Partial — elevator yes, contractor no (immediate path), shared basis projection only |

## Findings

- **NPC-01 (High, F109-01)** — see [findings-and-fixes.md](findings-and-fixes.md).
- **NPC-02 (Low)** — resolved in current source: buyer offers (`elevatorBuyerAlternatives`
  via `rankHaulDestinations` in `logistics.ts`) add the NPC share into
  `queuedBu`, and `remainingReceivingBu`/`unifiedReceivingQueue` include NPC
  occupancy.
- **NPC-04 (Low)** — shared basis projection has no settlement consumer.

---

## Implementation status (2026-12-31)

**Fully functional after remediation.** NPC-01 is implemented and verified: the
immediate `hire_contractor` path enforces the arena NPC share through
`bookContractor`, both immediate and future refusals publish
`remainingCapacityPct`, observation and market reads share
`contractorContext`, and `shareArenaCapacity` delegates to
`npcContractorSharePct`. NPC-04 is implemented via `npcMarketPressureBpsByCrop`
feeding the Night `stepMarketPrices` close, while `clearSharedMarket` stays an
explicit `projection: true`. See [findings-and-fixes.md](findings-and-fixes.md)
and [verification.md](verification.md).
