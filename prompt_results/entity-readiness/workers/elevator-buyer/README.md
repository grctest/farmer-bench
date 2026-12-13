# Elevator buyer audit (Local elevator spot)

Entity: the elevator/buyer staff counterparty - `COUNTERPARTY.elevator`
(`elevator`) and the `elevator-staff` contact id - behind the `spot_elevator`
("Local elevator spot") channel, its slots, haul queue and settlement.

## Overall verdict: Partially functional

- **Technical support: present, with one gated-path gap.** Slots, booking,
  hauling, moisture/grade/dockage settlement, handling fee, persisted ticket,
  replay guard, standing, NPC slot competition, negotiation and observation are
  implemented and wired. The negotiated-sale settlement path skips the lien and
  food-safety gates that the elevator path enforces (ELEV-H1).
- **Economic viability: not verifiable from source alone.** The buyer pays the
  market mark with grade/moisture adjustments, charges 3 c/bu handling on the
  haul and freight by distance; whether a seed profits is undetermined because
  no fixed-seed run was executed (source-only, unattended audit).

No runtime probe was performed. Claims are **source-verified** or
**committed-artifact**; runtime behaviour is **not re-probed**.

## Fixed evidence setup

Seed 42, current shipped ruleset, opening scenario "standard diversified farm",
horizon 365 days.

## Missing named buyer person ID

There is no catalog person entity for the buyer. The only identity is the
reputation key `elevator` (`engine/reputation.ts:16-43`) and the contact id
string `elevator-staff` bound to `spot_elevator`
(`catalog/data/markets/markets.json:36`). Negotiations address
`elevator-staff`, which folds to `elevator` standing
(`engine/buyer-standing.ts:26-36`). A farmer can address the buyer, but there is
no named person with a profile - ELEV-M1.

## Documents

| Document | Section-3 stages |
|---|---|
| [stage-01-identity-standing.md](./stage-01-identity-standing.md) | 1 identity/reachability, 2 best/worst relations, 3 standing credential |
| [stage-02-hours-slots-grading.md](./stage-02-hours-slots-grading.md) | 4 hours/slots/capacity, 5 assignment/review, 7 moisture/dockage/grade |
| [stage-03-settlement-queues.md](./stage-03-settlement-queues.md) | 6 receipt/payment, 9 haul queues, 10 co-op/neighbour parity |
| [stage-04-behaviour-failure-durability.md](./stage-04-behaviour-failure-durability.md) | 8 autonomy/coaching, 11 failure modes, 12 economics/invariants, 13 durability |
| [findings-and-fixes.md](./findings-and-fixes.md) | ranked findings with fixes and regressions |
| [verification.md](./verification.md) | evidence classes, setup, what was not verified |

## Core loop

`get_elevator_slots` -> `schedule_delivery` (books capacity, contested with
NPCs) -> `haul_load` (freight + 3 c/bu handling, moves grain to elevator
storage) -> `settle_elevator` (asserts saleable, lien, grade, shrink, drying,
dockage; persists a ticket and pays once) -> `get_market_standing` /
`get_reputation` / `get_upcoming_obligations` observe the result. Negotiation
(`open_negotiation` -> `make_negotiation_offer` -> `settle_negotiated_sale`) is
the alternate price path with different gates.
