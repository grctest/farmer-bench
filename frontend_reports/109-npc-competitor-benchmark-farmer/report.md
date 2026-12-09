# The NPC-competitor benchmark farmer

## Verdict
**Playable with manual fallback.** Competitors tick automatically and all arena/read tools exist, but no surface shows the arena or relative rank, and Guided Farm cannot schedule deliveries or see elevator or contractor contention.

## Player loop
Run the season while scripted NPC competitors consume shared elevator slots and contractor capacity; check the arena summary and relative rank; book deliveries early or route to an alternate outlet when a slot is taken; keep the farm's NAV and standing ahead of the NPCs; and finish the season with the farm's result kept separate from the official board.

## Required actions
- Arena and standing: `get_competitors`, `get_shared_market`, `get_market_standing`, `get_reputation`.
- Elevator: `get_elevator_slots`, `get_elevator_matrix`, `schedule_delivery`, `haul_load`, `settle_elevator`, `store_grain`.
- Contractor capacity: `hire_contractor`, `get_contractor_market`, `get_contractor_rate`, `get_action_capacity`.
- Sale and comparison: `get_market_prices`, `sell_spot`, `get_nav_breakdown`.
- Clock: `get_work_orders`, `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| See competitor arena/rank | No | Partial - `get_competitors` output in Inbox | No - AI cockpit shows logs only | No arena panel anywhere |
| Elevator slot contention | No | Yes via read tools and delivery alerts | No | No queue board |
| Contractor capacity | No | Partial - contractor tools exist; no capacity display | No | No shared-capacity readout |
| Route around contention | No | Yes - alternate buyer/spot tools | No | No enabling hint beside a taken slot |
| Relative NAV/standing | No - HUD shows only own NAV | Partial - `get_nav_breakdown`, `get_reputation` | No | NPC rank never shown beside the farm |
| Deliver and settle grain | Partial - `Sell product`; no haul/schedule | Yes | Generic run only | Guided cannot run the elevator path |
| Season end and comparison | Yes - Finish phase | Yes | Runs a season, but the cockpit has no comparison | Compare screen cannot include NPCs |

## Critical gaps
- No competitor arena card: booked NPC units, remaining elevator slots and contractor hours are only obtainable by calling read tools and reading raw Inbox text.
- No relative rank view beside the farm; the official board correctly excludes NPCs, but there is no in-session "you vs NPC" readout.
- Guided marketing lacks `schedule_delivery`, `haul_load` and `settle_elevator`, so the contention loop cannot be played there.
- No alternative-outlet helper when a slot is taken; the player must know which buyer or spot tool to try.
- No seed/opening-scenario choice, no stance/observability control, and the AI cockpit cannot select this strategy or watch arena state.

## Recommended UX
- Add a **Market arena** card: NPC standings, booked units, elevator queue and contractor hours, plus the farm's relative rank with a clear "not official" label.
- Add a **Delivery** flow to Guided (schedule, haul, settle) with slot availability and an alternate-buyer suggestion when the queue is full.
- Show contractor capacity in the work-order board and warn before booking when NPC demand has consumed it.
- Make the arena summary a first-class read (not raw Inbox) and add it to the AI cockpit's run view.
- Add seed/scenario/stance fields to session creation and a strategy prompt plus scenario selector to the AI cockpit.

## Priority
P2 - the arena is a distinctive benchmark lens; a single arena card plus the delivery flow would cover it.

## Acceptance script
1. Start a Manual session and call `get_competitors`; confirm NPC names, booked units and relative rank.
2. Read `get_elevator_slots` before and after booking a delivery; confirm remaining capacity shrinks.
3. Try to deliver when the queue is full; confirm the refusal names an enabling alternative and the farm can still sell elsewhere.
4. Check contractor capacity after NPC bookings and hire a contractor for a work order.
5. Finish the season and confirm the NPC comparison does not enter the official leaderboard.
6. Open AI cockpit and document that no arena or relative-rank view exists there.

## Core dependencies (out of scope)
- F109-01 (High, still open): NPC contractor-capacity contention is published but not applied (`shareArenaCapacity` is only called by validity evidence).
- F109-02 (High, still open): two `DAILY_RETURN_BPS` tables can drift.
- Opening-scenario selection is absent from `createRun`/`CreateSessionRequest`; the UI also omits seed, stance and observability.
- Arena advancement and shared-capacity helpers live in `src/farmbench/engine/competitor-arena.ts` and `src/farmbench/runner/competitors.ts`; this report does not re-audit them.
