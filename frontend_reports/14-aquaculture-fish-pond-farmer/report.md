# The aquaculture / fish-pond farmer

## Verdict

Playable with manual fallback - all seven pond tools exist in the session surface, but Guided Farm has no pond action, pond entity or pond status card, so a pond-only player lives entirely in the Manual tool browser.

## Player loop

Build a pond on an owned, unoccupied field, stock fingerlings, care for the pond through a 120-day growth window, book and complete the harvest work order, and sell fish at the published provisional price. The cycle then restocks for a second bounded cycle if the price and survival support it. Success requires the pond structure and fish lot to appear in NAV and every cost to settle exactly once.

## Required actions

- Orientation: `get_fish_pond_status`, `get_observation`, `get_profit_levers`, `get_enterprise_status`
- Build: `build_fish_pond` (`fieldId`, `acres`)
- Stock and care: `stock_fish_pond`, `manage_fish_pond`
- Growth window: `advance_aquaculture_night` through the canonical tick (not as a manual double-advance)
- Harvest: `harvest_fish_pond` (creates the harvest work order), then activate/complete it through the scheduler
- Sale: `sell_fish`
- Settlement: `get_nav_breakdown`, `get_inventory`

## UX coverage

| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Pond status | No | Yes | Agent can call | No pond entity or status card anywhere |
| Enterprise status | No | Yes | Agent can call | No enterprise portfolio view |
| Observation / profit levers | No | Yes | Agent can call | Must read raw inbox output |
| Build pond | No | Yes, field picker available | Agent can call | No Guided build flow or capital preview |
| Stock fingerlings | No | Yes; pond id typed by hand | Agent can call | No pond picker or per-acre cap hint |
| Care / health / water | No | Yes | Agent can call | No care due dates or pond health display |
| Growth advance | No | Yes (`advance_aquaculture_night`) | Agent runs the tick | Manual night tool can double-advance a live session |
| Harvest | No | Yes | Agent can call | No work-order tray to activate the harvest order |
| Sell fish | No | Yes; lot id typed by hand | Agent can call | No lot/grade/price view; `lotId` is not bound to quantity |
| Restock / second cycle | No | Yes | Agent can call | Nothing tracks cycle state |

## Critical gaps

- Guided Farm has no aquaculture concept: `action-catalog.ts` contains no pond tool, and `TurnContext` carries no pond list, so the pond cannot even be selected. The farm board only shows fields, herds and buildings.
- The field picker is the one good entity hook: `build_fish_pond` takes `fieldId`, which both Guided and Manual can pick. Every other pond argument (pond id, fingerlings, lot id) is free text.
- Harvest is a work-order flow. Guided has no `activate_work_order`, and the Manual path requires the player to find the order in the work-order list and activate it with a machine/operator, then wait for the scheduler.
- The separate `advance_aquaculture_night` tool is exposed next to the canonical tick; using it from Manual in a live session risks advancing the pond twice.
- There is no pond/enterprise NAV view; pond capital, structure and fish lot are only visible in raw observation or the terminal NAV breakdown.
- The AI cockpit can launch an agent against the whole farm, but cannot be given a "pond only" persona or opening, and there is no in-run steering.

## Recommended UX

- Add a pond tile to the farm board/selected entity, backed by a `ponds` list in `TurnContext`, showing acres, fingerlings, days-to-maturity, survival, health and water state.
- Add a Guided "Pond" group: Build (field picker, capital preview) -> Stock -> Care -> Harvest -> Sell, each enabled from the pond status.
- Reuse the work-order tray for the harvest order with activate/resume/cancel.
- Add a pond sale panel with lot selection, grade, provisional price and net proceeds.
- Hide or clearly gate the standalone `advance_aquaculture_night` in live sessions.
- Add an "Enterprise" card showing pond capital, inventory value and NAV contribution.

## Priority

P1: pond entity in context plus the Pond Guided group. P2: harvest work-order tray and sale panel. P3: enterprise NAV card and night-tool gating.

## Acceptance script

1. Open `/game`, start a farm, select a free field.
2. Look for a pond action in Guided Farm; record that none exists, then open `build_fish_pond` from Manual with that field.
3. Confirm cash and structures change; check `get_fish_pond_status`.
4. Stock fingerlings with `stock_fish_pond`; run one care action.
5. Advance days normally until the growth window matures; do not use the standalone night tool.
6. Harvest with `harvest_fish_pond`; find the created work order and activate it.
7. Sell the fish lot with `sell_fish`; compare cash and inventory before/after.
8. Restock and repeat a second cycle; verify the pond and lot show in `get_nav_breakdown`.

## Core dependencies (out of scope)

- `sell_fish` uses `lotId` only for the lien guard, so sale quantity/value are not bound to the persisted lot - known F14-04 (Medium).
- The standalone `advance_aquaculture_night` tool can double-advance a live session alongside the canonical tick; that is an engine/tool-surface issue.
- There is no aquaculture opening preset; the standard opening is the only starting farm.
