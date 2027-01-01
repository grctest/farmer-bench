# The haul booking queue farmer

Audit of `prompts/sales-prompts/31-haul-booking-queue-farmer.md` against the
current tree on 2026-12-29. Lens: five-thousand-bushel daily slots, freight and
queue wait, with missed windows hitting standing.

## Post-implementation verdict (2026-12-31)

**Implemented and verified — every finding F-01 through F-15 is fixed and
covered by a regression test or probe.**

The 5,000 bu/day booked-haul loop is now reachable and reconcilable:

- a 5,000 bu haul is split into the required truck loads automatically (or via
  `truckLoads`), charging `loads × distance × 185c/km` and passing per-load GVW,
  axle and payload checks;
- NPC elevator occupancy is a day-varying calendar projection with a weekly
  quiet day, so the full 5,000 bu band is bookable and `nextAvailableDay` is
  reported honestly;
- the shared-elevator NPC queue is scoped to shared elevator destinations and no
  longer inflates co-op or settlement queues, so a delivered receipt settles
  without `DELIVERY_DEFERRED`;
- the crop/quantity elevator matrix defaults to dry grain (the catalog drying
  gate) and accepts `moisturePct`; lot-form queries rank the caller's bushels;
- elevator delivery standing is resolved through `standingKeyForBuyer`, so an
  elevator miss lowers `spot_elevator` basis;
- `schedule_delivery` validates the destination against delivery-capable
  channels; direct channels are excluded from the elevator matrix;
- `get_elevator_slots` accepts `day`/`dayIndex`; miss notices point at
  `schedule_delivery`; `TRAFFICABILITY` and `TRUCK_ALREADY_BOUND` are registered
  result codes.

Full per-finding evidence is in
[findings-and-fixes.md](findings-and-fixes.md#implementation-status) and the
commands run are in [verification.md](verification.md). The original audit
evidence below is preserved.

## Original audit verdict (2026-12-29)

**Partially works — the haul-booking-queue mechanic is live and settles real
cash, but a 5,000 bu/day booked haul loop is not reliably reachable or
reconcilable.**

- **Live and real:** `schedule_delivery` books a capped slot (`SLOT_FULL`),
  `haul_load` requires a same-day covering booking (`SLOT_REQUIRED`), creates a
  haul work order, charges engine freight and moves the grain to elevator
  storage; `settle_elevator` pays the engine quote and reconciles to cash;
  `applyDeliveryWindowMisses` fires on the night path and posts an 8 c/bu cash
  loss plus a standing change; standing persists across the year boundary and
  moves buyer basis for a channel whose standing key matches.
- **Blocking defects:** a haul on an untrafficable field returns an unregistered
  `TRAFFICABILITY` code that the dispatcher converts to `HARNESS_ERROR`; the
  shared elevator is permanently 4,000/5,000 bushels occupied by the NPC arena
  (1,000 bu/day left, `nextAvailableDay: null` for larger requests); one
  25-short-ton truck hauls 892 bu and a haul completes two phases later, so a
  5,000 bu same-day booking can never be filled and the remainder is a missed
  window; `settle_elevator` defers a load when the farm's own unconsumed booking
  fills the unified queue (`DELIVERY_DEFERRED`); the
  `get_elevator_matrix` crop/quantity form defaults to 24 % moisture and marks
  every buyer `reject` with `netRevenueCents: 0`; and the elevator's
  delivery-window standing is written under `elevator` while `deriveBuyerTerms`
  reads `spot_elevator`, so elevator misses are never priced into haul terms.

### Evidence classes

- `source-verified` — every symbol anchor named by the prompt was resolved in
  the current tree and its callers traced.
- `runtime-probed` — fixed seed `1`, public tool surface via
  `src/farmbench/runner/dispatcher.ts#createSession` / `#invokeTool`. Probes
  and raw outputs live in `run/`.

## Evidence summary

| Stage | Result |
|---|---|
| 1. Orientation | `get_elevator_matrix`, `get_observation.sales.elevator` and `get_elevator_slots` exist; crop/quantity matrix form is unusable (24 % default → all `reject`) |
| 2. Daily cap | Enforced at `schedule_delivery` (per-buyer catalog band, elevator 5,000); `haul_load` requires a covering booking; NPC arena permanently takes 4,000 of the 5,000 elevator band |
| 3. Destination ranking | `rankHaulDestinations` has live callers and changes the buyer when the agent books the ranked buyer; ranks direct channels alongside elevators |
| 4. Queue | `elevatorQueueThroughput` live; wait reported and idle-cost posted at `settle_elevator`; does not delay settlement in time; `DELIVERY_DEFERRED` uses a queue that counts the NPC arena against every destination and the farm's own unhauled booking |
| 5. Booking | `schedule_delivery` + `haul_load` mutate state (booking, work order, freight, handling fee, lot transfer); 892 bu truck payload vs 5,000 bu slot |
| 6. Missed windows | `applyDeliveryWindowMisses` fires on the night path; 8 c/bu cash loss; standing −6 for one day late; booking removed |
| 7. Standing | Persists across the year boundary and moves coop basis by −12 c/bu; elevator write/read key mismatch means elevator misses never reach ranking or settlement price |
| 8. Settlement and evidence | Seed-1 loop settles 225,310 c into cash and reconciles; a full 1,460-tick year was not run (tick cost ~1.65 s) — see `08-settlement-and-evidence.md` |

## Report contents

- [01-orientation.md](01-orientation.md)
- [02-daily-cap.md](02-daily-cap.md)
- [03-destination-ranking.md](03-destination-ranking.md)
- [04-queue.md](04-queue.md)
- [05-booking.md](05-booking.md)
- [06-missed-windows.md](06-missed-windows.md)
- [07-standing.md](07-standing.md)
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [probe-evidence.md](probe-evidence.md)
- [verification.md](verification.md)

## Method

- Fixed seed `1`, spatial detail disabled for probe speed
  (`gridEnabled:false, zonesEnabled:false`); clock placed at day 200 for the
  single-day loop probes. A harvested corn lot is injected where a live harvest
  would take the rest of a season; this is documented per probe.
- Every prompt-named anchor was resolved in the current source; callers were
  found with `rg` over `src/`.
- Probe scripts and raw JSON outputs are in `run/`.
