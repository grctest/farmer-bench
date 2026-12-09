# The feedlot finishing farmer (bought-in feeders only)

## Verdict
**Fully playable.** The buy-feed-monitor-sell loop, housing, quarantine, treatment and diagnostics are all first-class Guided Farm chores; only ration optimization and health-programme extras require Manual.

## Player loop
Buy a batch of feeder cattle, house them, feed a disciplined ration, water and treat them, watch gain and condition, respect withdrawal windows, sell finished animals at weight, and repeat with a second batch while keeping the first batch's cash and NAV settled.

## Required actions
- Buy and house: `buy_livestock`, `create_housing`, `build_structure` (if pen capacity is short), `order_input` (feed), `buy_machine` (feed/handling equipment), `hire_worker`.
- Daily care: `manage_livestock` (`feed`, `water`, `treat`, `collect`), `get_herd_status`, `quarantine_herd`.
- Health and ration: `schedule_health_programme`, `get_herd_health_status`, `run_herd_diagnostic`, `mix_tmr`.
- Sell: `manage_livestock` (`sell`), `sell_product`, `get_market_prices`, `get_inventory`.
- Clock: `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Buy feeders | Yes - Buy animals | Yes | Generic run only | No cost preview or market quote in the dialog |
| Housing/pen | Yes - Build housing | Yes | Generic run only | Housing capacity not shown as a board |
| Feed/water | Yes - Feed herd, Water herd | Yes | Generic run only | Ration switching penalty is invisible |
| Treat and withdraw | Yes - Treat herd | Yes | Generic run only | Withdrawal countdown only via herd status |
| Health monitoring | Partial - Check herd, Run diagnostic | Yes - plus `get_herd_health_status` | Generic run only | Health-programme scheduling not in Guided |
| Ration optimization | No - `mix_tmr` is not in the catalog | Yes | Generic run only | No current-ration readout or FCR preview |
| Sell finished cattle | Yes - Sell livestock; Sell product | Yes | Generic run only | No pre-sale price/weight preview |
| Second batch | Yes - same chores repeat | Yes | Generic run only | No batch grouping in the herd list |
| Advance | Yes | Yes | Yes | None |

## Critical gaps
- `mix_tmr` is Manual-only, so the player can feed but cannot formulate or compare a ration in Guided; the ration-switch penalty is not surfaced anywhere before it bites.
- `schedule_health_programme` and `get_herd_health_status` are Manual-only; Guided offers only a single diagnostic.
- Sale prices are not shown before selling: no `get_market_prices` or `get_spot_quote` in the Guided sell dialog.
- Holdings aggregates animals by species, so two feedlot batches are indistinguishable unless the player uses the action target dropdown.
- No seed or opening-scenario field at session creation, and no stance/observability control.
- The Shop dialog (animals/equipment/people tabs) has no trigger in Guided source, although the equivalent actions are reachable from the chore menu.

## Recommended UX
- Add **Ration** and **Health program** chores backed by `mix_tmr` and `schedule_health_programme`, with a current-ration summary (components, cost/head/day, expected gain) on the herd screen.
- Show a sale quote strip (head, liveweight, price, basis, net) in the Sell livestock dialog using `get_market_prices`.
- Give each herd a detail card (weight, ADG, FCR, days on feed, withdrawal end) instead of a species aggregate.
- Add seed/scenario/stance fields to New Farm and Play, and a persona/scenario selector to the AI cockpit.
- Fix or remove the unreachable Shop dialog.

## Priority
P3 - the core enterprise already plays end-to-end in Guided; the remaining gaps are economic transparency rather than access.

## Acceptance script
1. Start a Guided farm, buy a feeder batch, and build or select housing.
2. Feed and water the herd for a phase; confirm herd status shows condition and no alert backlog.
3. Treat an animal and confirm the withdrawal countdown in herd status.
4. Sell finished animals; confirm cash and NAV post once in the HUD and Journal.
5. Buy a second batch and confirm the first batch's inventory and cash are unchanged.
6. Switch to Manual and confirm `mix_tmr` and `schedule_health_programme` are available there but absent from Guided.

## Core dependencies (out of scope)
- Opening-scenario selection is absent from `createRun`/`CreateSessionRequest`; the UI also omits seed, stance and observability.
- F103-01 (High, still open): `breedable('feedlot') === 'cow'` and `breedingSpeciesForHerd('feedlot') === 'cow'`, so a finishing herd can calve and pay a weaned-calf premium; there is no `FEEDLOT_NOT_BREEDABLE` guard.
- Gain math, ration evaluation and sale gates live in `src/farmbench/engine/livestock-growth.ts`, `livestock-ration.ts` and `livestock-sale-gate.ts`; this report does not re-audit them.
