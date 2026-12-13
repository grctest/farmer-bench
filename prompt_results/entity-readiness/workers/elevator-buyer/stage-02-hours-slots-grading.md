# Stage 02 - Hours, slots, assignment and grading (stages 4, 5, 7)

Evidence class: **source-verified**. Runtime not re-probed.
Setup: seed 42, current ruleset, standard diversified farm, 365 days.

## Stage 4 - Operating hours, slots and capacity

**Verdict: fully functional (with coarse slot accounting).**

- Hours: `ELEVATOR_OPERATING_HOURS_PER_DAY = 10` (`engine/elevator.ts:44`) is
  consumed by queue/throughput pricing (`elevatorQueueThroughput`) and by
  work-order planning (`tools/work-order-planning.ts:587-591`), and published
  in observation (`engine/observe-views.ts:1525`) and the elevator matrix
  (`registry/logistics.ts:521`). Receiving itself is governed by the catalog
  phase slots (`deliveryWithinHours`, `registry/logistics.ts:261-285`):
  morning/afternoon for `spot_elevator`, and `schedule_delivery` rejects an
  out-of-hours call with `OUT_OF_HOURS` (`:1310-1335`).
- Slots are finite and contested: the competitor arena publishes seven rolling
  days at 5,000 units/day with NPC owner bookings
  (`engine/competitor-arena.ts:100-180`); `get_elevator_slots` reports them
  (`registry/foundation.ts:994-1010`); `schedule_delivery` counts the farm's own
  bookings plus `competitorQueueBuForDay` against the receiving cap and returns
  `SLOT_FULL` with the next available day (`registry/logistics.ts:1360-1400`).
  The capacity ceiling is 5,000 bu for `spot_elevator`
  (`catalog/data/grain-handling/receiving.json`) matching the arena cap.
- A slot cannot be caller-forged: `schedule_delivery` writes the booking item
  itself and mirrors it into the arena (`withFarmSlotReservation`,
  `logistics.ts:307-328`).
- Wet grain: `buyerDispositionForMoisture` = `elevatorMoistureDisposition`
  (`elevator.ts:391-414,516`), applied by the shared `assertLotSaleable`
  severe-moisture gate (`:453-512`) and by the ranked offer `disposition`
  (`:628-640`). A severe-moisture lot is rejected with `ELEVATOR_REJECTED` and
  `enablingTool: manage_storage`, `action: dry_batch`.
- Coarse accounting: `elevatorSlots` assigns the same aggregate NPC
  `bookedUnits` to every one of the seven days, and `get_elevator_slots`
  computes `availableUnits = capacity - booked` without subtracting the farm's
  reservation, while the observation slice does subtract it
  (`observe-views.ts:1515-1519`). Two slot reads can disagree - ELEV-L2.

## Stage 5 - Task assignment, review and delegation

**Verdict: fully functional.**

- `settle_elevator` (`registry/logistics.ts:1420-2110`) requires the lot to be
  in elevator storage (`NOT_AT_ELEVATOR` with `haul_load`), checks the
  persisted replay key before the lot lookup (`ALREADY_SETTLED`, `:1448-1470`),
  asserts saleable (`:1481-1489`), checks the lien (`:1489-1502`), resolves
  grade/moisture/dockage from the lot, and only then posts.
- Rejections return the unchanged state; a refused lot never becomes cash.
- Alias keys are normalized by `stringArgAny` (`lotId/lot_id`,
  `ticketId`, `dest/destination`).
- Caller price, basis and premium are ignored and reported (`ignoredArgs`,
  `:2085-2095`); the ticket is built from engine truth.
- Scope note: `ORG_OWNER_ID` (`engine/delegation.ts`) is not consulted by
  `settle_elevator`; no acting-as authority gate exists on this sale tool. The
  same is true of most sale tools, so it is recorded as a scope observation, not
  ranked.
- Gap (ELEV-H1): the negotiated sale path (`settle_negotiated_sale`,
  `registry/advanced-systems.ts:586-780`) validates the session, lot, unit and
  price band and checks buyer standing, but never calls
  `lienSaleStatusForLot`, `assertLotSaleable` or the food-safety lot block.

## Stage 7 - Moisture, dockage and grade haircuts

**Verdict: fully functional.**

- Moisture: severe gate via `assertLotSaleable`; above the drying gate,
  `elevatorScaleShrink` and `elevatorDryingFeeCents` reduce paid bushels and
  cash (`registry/logistics.ts:1725-1760`, `engine/elevator.ts`).
- Grade: `effectiveGradeForLot` + `gradeDiscountFromPriceCents` produce the
  haircut (`registry/logistics.ts:1782-1810`); the ticket prints the grade line.
  A sample-grade lot is priced at the engine sample quote, never as a clean
  lot (`engine/markets.ts:1031-1038`).
- Dockage: cracked grain, inspection defect and mycotoxin dockage are separate
  ticket lines (`engine/elevator.ts:955-980`).
- Observability before delivery: `get_elevator_matrix` returns each
  destination's `disposition`, `discountCents`, `dryingCents`, ticket lines and
  settlement cents for a lot (`registry/logistics.ts:800-930`).
- A rejected lot leaves inventory and cash untouched (early returns).

## Evidence matrix

| Stage | Tool/action | Schema/registration | Handler | Engine mutation | Night/scheduler | Observation | Settlement |
|---|---|---|---|---|---|---|---|
| 4 | `schedule_delivery`, `get_elevator_slots` | closed fallback schemas | `logistics.ts:1310`; `foundation.ts:1231` | arena slot + scheduled item | competitor system refreshes arena | `get_elevator_slots`, observation slice | booking only |
| 5 | `haul_load`, `settle_elevator` | generated + explicit | `logistics.ts:960,1420` | inventory move, ledger, settlements | work orders | matrix, standing | `postLedgerEntry` once |
| 7 | `settle_elevator`, `get_elevator_matrix` | explicit | same | shrink/drying/dockage/grade | n/a | ticket lines | ticket net = cash posted (reconciled `:2035-2055`) |
