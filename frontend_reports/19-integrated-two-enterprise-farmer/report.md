# The integrated two-enterprise farmer (cross-domain seams)

## Verdict

Playable with manual fallback - Guided Farm covers the basic crop chores and generic herd actions, but the shared forage/feed or pollination seams, manure return, capacity contention and work-order carry-over are Manual-only.

## Player loop

Pick one linked pair - cattle + forage crop, or bees + pollinating crop - and run both domains through the same season. Produce or share the input (hay/silage into feed, hives into pollination), do the partner enterprise's work, return the by-product (manure into soil nutrients, honey into a saleable lot), and sell both outputs. The test is whether the seam changes production or cash, not whether two enterprises merely coexist.

## Required actions

- Orientation: `get_field_status`, `get_herd_status` or `get_apiary_quality`, `get_profit_levers`, `get_observation`
- Shared input: `manage_forage` or a hay lot into `manage_livestock` (`feed`), `mix_tmr` (ruminants), `manage_bees` (`place`)
- Partner work: `manage_livestock` (`feed`/`water`/`treat`), `plant_field`, `spray_field`, `harvest_field`, livestock chores
- Capacity: `get_action_capacity`, scheduler qualification
- Return flow: `manage_manure` (haul/compost), `apply_manure`, apiary honey harvest and grading
- Work-order interaction: `start_work_order`, `activate_work_order`, `pause_work_order`, `resume_work_order`, `cancel_work_order`, carry-over
- Sales: `sell_spot`, `sell_forage`, `sell_product`, apiary harvest/sale
- Settlement: `get_nav_breakdown`

## UX coverage

| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Field status | Yes | Yes | Agent can call | Works |
| Herd status | Yes | Yes | Agent can call | Works |
| Apiary quality | No | Yes | Agent can call | No apiary entity or quality card |
| Profit levers / observation | No | Yes | Agent can call | Raw inbox only |
| Produce forage / hay lot | No | Yes (`manage_forage`) | Agent can call | No forage harvest card |
| Feed herd | Yes | Yes | Agent can call | Guided feed form does not show forage lot availability |
| Mix TMR | No | Yes | Agent can call | No ration builder |
| Place bees / pollination | No | Yes | Agent can call | Pollination effect is invisible |
| Plant / spray / harvest | Yes | Yes | Agent can call | Works |
| Action capacity | No | Yes | Agent can call | No shared-capacity board |
| Manure haul / compost / apply | No | Yes | Agent can call | No nutrient-return view |
| Work-order pause / resume / cancel | No | Yes | Agent can call | No work-order tray or carry-over status |
| Sell spot / forage | No | Yes | Agent can call | Guided only has generic `sell_product` |
| Honey harvest / sale | No | Yes | Agent can call | No honey lot UI |
| Combined NAV | Header NAV only | Via `get_nav_breakdown` | Agent can call | No two-enterprise P&L |

## Critical gaps

- The seam is invisible. Guided can feed a herd and plant a field, but nothing shows the hay lot produced by forage entering the feed action, or hives placed actually raising pollination. The player cannot tell a real seam from two independent checklists.
- No capacity board. `get_action_capacity` is Manual-only, so machine/worker contention between planting, harvest, forage and livestock chores only shows up as a queued work order.
- Work-order carry-over has no UI: pause, resume, overdue auto-cancel and preemption are raw scheduler forms.
- Manure return has no surface; haul, compost and application are separate raw tools with no nutrient ledger view.
- The apiary branch has no entity, card or honey lot view.
- Sales are fragmented: Guided sells only via `sell_product`, while forage and spot lots need Manual tools.
- The AI cockpit cannot be told which pair to run or how to prioritize shared capacity.

## Recommended UX

- Seam card for the chosen pair: "Forage -> Feed" or "Bees -> Pollination" with produced, consumed, remaining and a confirmation that the receiving domain applied it.
- Shared capacity board: machines, workers and active/queued work orders grouped by enterprise, with contention warnings and a one-click pause/resume.
- Work-order tray with overdue reason and auto-cancel countdown.
- Nutrient loop card: manure -> compost -> field nutrient delta.
- Apiary card: hives, placement, pollination factor, honey lot and sale.
- Two-enterprise P&L / NAV card.
- Extend Guided animal and crop groups with forage, manure and bee placement actions.

## Priority

P1: seam card and shared capacity board. P2: work-order tray and nutrient loop. P3: apiary card and combined P&L.

## Acceptance script

1. Open `/game`, start a farm, and note both enterprise status cards.
2. Plant a forage crop and harvest it with `manage_forage`; confirm a hay lot exists.
3. Feed the herd from Guided; confirm the forage lot was consumed (inventory before/after).
4. Open `get_action_capacity`; plant and harvest while a livestock chore is pending; observe queueing.
5. Pause, resume and cancel a work order from Manual; confirm state changes.
6. Haul and apply manure; check field nutrient change.
7. Sell both outputs (forage/spot and product); reconcile NAV.
8. Repeat the seam cycle and confirm no duplicate nutrient or product credit.

## Core dependencies (out of scope)

- Forage head-day budget alerts do not bind to actual herd consumption/ration state - known F19-02 (Medium).
- Pollination and nutrient settlement are engine contracts; the UI can only surface them.
- There is no two-enterprise opening preset.
