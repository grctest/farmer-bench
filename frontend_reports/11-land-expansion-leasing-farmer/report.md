# The land-and-capital expansion farmer

## Verdict

Playable with manual fallback - every land, credit, water and machinery tool exists in the session surface, but Guided Farm exposes none of the capital/land actions, so the whole expansion loop has to be driven from the Manual tool browser.

## Player loop

Start on the standard opening, read borrowing headroom, the payable wall and auction/lease opportunities, then finance and acquire land, water and machinery. The player farms the added acres, settles rent installments, loan service, property tax, upkeep and insurance before their deadlines, and repeats a second lease or purchase cycle if the first pays. Success is NAV growth after the added land and machinery pay for themselves inside the season; technical support and profitability are separate questions.

## Required actions

- Orientation: `get_credit_status`, `get_lender_status`, `get_upcoming_obligations`, `project_cash_flow`, `get_nav_breakdown`, `get_run_config`, `get_land_auctions`, `get_observation`
- Capital: `request_credit`, `borrow_operating_line`, `request_emergency_micro`, `pledge_collateral`, `release_lien`, `file_lender_package`
- Land acquisition: `get_land_auctions`, `bid_on_land_auction`, `buy_land`, `sell_land`
- Leasing: `create_lease`, `lease_pasture`, `get_lease_status`, `settle_crop_share`, `give_lease_notice`, `terminate_lease`, `request_rent_renegotiation`
- Water and infrastructure: `buy_water_right`, `get_water_status`, `test_well`, `install_tile`, `winterise_irrigation`, `get_winterisation_status`, `repair_burst_pipe`, `register_infrastructure_asset`, `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `get_infrastructure_status`, `get_power_status`
- Machinery: `get_contractor_market`, `buy_machine`, `lease_machine`, `hire_contractor`, `lay_up_machine`, `buy_automation`, `service_automation`, `get_automation_status`, `report_grid_outage`, `refuel_generator`
- Field work on added acres: `start_work_order`, `activate_work_order`, `plant_field`, `irrigate_field`, `harvest_field`

## UX coverage

| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Credit check and loan request | No | Yes, generic schema form | Agent can call; cockpit cannot inject the expansion plan | No credit card, no headroom/denial explanation, no offer comparison |
| Land auction / buy / sell land | No | Yes, generic form; parcel ids typed by hand | Agent can call | No parcel picker, no auction countdown or bid history in either mode |
| Lease create / status / notice / settle | No | Yes, generic form; lease ids typed by hand | Agent can call | No lease dashboard, rent calendar or crop-share settlement flow |
| Water right / well / tile / pipe repair | No | Yes; field picker exists | Agent can call | No water or infrastructure status card; only the field entity is selectable |
| Machinery buy | Yes (`buy-machine`) | Yes | Agent can call | Guided covers purchase only |
| Machinery lease / contractor / automation | No | Yes | Agent can call | No guided actions for `lease_machine`, `hire_contractor`, `buy_automation`, `service_automation`, `lay_up_machine` |
| Power / generator status and refuel | No | Yes | Agent can call | Nothing surfaces power state outside the raw tool list |
| Till a field | Partial - `start_work_order` creates a proposed order | Yes, then `activate_work_order` | Agent can call | Guided Farm has no activate/resume work-order action, so its own till action dead-ends |
| Plant / irrigate / harvest | Yes | Yes | Agent can call | Fields materialized by a new lease only appear after the next turn context refresh |
| NAV, obligations, cash-flow projection | Header NAV only | Yes through tools and inbox | Agent can call | No finance panel; the player must read raw inbox entries |
| Sell output | Yes (`sell_product`) | Yes | Agent can call | Generic product sale only; no per-lot sale view |

## Critical gaps

- Guided Farm is not an expansion mode. `src/_astro/src/game/action-catalog.ts` defines 34 fixed chores and contains no credit, land, lease, notice, water-right, drainage, contractor, automation, power or insurance action. The capital/land tech tree is entirely outside the Guided surface.
- The Shop dialog (`src/_astro/src/components/game/shop-dialog.tsx`) is mounted in `GameScreen.tsx` but no control calls `setShopOpen(true)`, so the seeds/inputs/animals/equipment/people tabs can never be opened.
- Parcels, leases, water rights, policies, automation assets and contractor bookings are not part of `TurnContext` (`src/_elysia/app/src/sessions/observation.ts` only sends fields, herds, work orders, machines, workers, housings, inventory, crops and products). Neither the Guided dialog nor `SchemaForm` can offer them as entity pickers; the Manual form degrades to free-text ids.
- The Guided till action calls `start_work_order`, which creates a `proposed` order. Only `activate_work_order` binds a machine and operator, and Guided Farm has no such action, so the field is never worked from Guided alone.
- Human session creation has no seed field (`GameScreen.tsx`, `PlayScreen.tsx` only offer a blind-seed checkbox) and no opening/ruleset/difficulty selector, so a fixed-seed expansion run cannot be reproduced or configured from the UI.
- The AI cockpit can launch an agent but cannot receive the persona, opening scenario or a strategy plan; it is automation without direction, not automation of this strategy.

## Recommended UX

- Add a Guided "Land & Capital" group: credit check -> request -> offer; land auction/buy/lease -> parcel picker -> terms preview; lease manager (rent due, notice date, crop-share settle); water and infrastructure status.
- Extend `TurnContext` and the entity pickers with parcel, lease, water-right, policy, pond, block and contract lists; reuse the existing `entityOptions` mechanism in `action-catalog.ts` and `SchemaForm`.
- Make the Shop dialog reachable from the Market group and add a Land tab to it.
- Add a finance dashboard card (credit headroom, obligations, cash-flow projection, NAV breakdown) with chips that open the enabling tool.
- Add a work-order tray with activate/resume/cancel to Guided Farm.
- Add a seed input and an opening-scenario selector to both human session forms.

## Priority

P1: entity pickers for land/lease/water records and Guided lease/credit actions. P2: finance dashboard and work-order activation. P3: Shop trigger and seed/opening selection.

## Acceptance script

1. Open `/game`, start a farm with the default seed, and note day/phase.
2. Run `get_credit_status` from Manual; confirm borrowing headroom is visible in the inbox.
3. Submit `request_credit`; advance phases until disbursement; confirm cash and debt both change in the header.
4. Run `create_lease`; confirm the new fields appear on the farm board after the next turn.
5. Till a leased field with the Guided till action; confirm a proposed order exists, then activate it from Manual and advance until complete.
6. Plant, irrigate and harvest that field; sell the output.
7. Check `get_upcoming_obligations`; advance to a rent/loan due date and confirm cash falls exactly once.
8. Check `get_nav_breakdown`; confirm land, water, machinery and debt are each present.
9. Repeat steps 4-8 for a second lease or purchase. Record that steps 2-5 are impossible in Guided-only mode.

## Core dependencies (out of scope)

- Opening scenarios in core are limited to `standard` plus seed-varied soil/machine-condition variants; there is no land-expansion opening preset.
- Rent renegotiation is registered twice (`negotiate_lease` and `request_rent_renegotiation`) - known F11-01.
- The session protocol accepts only `mode: 'manual'`; advisor/copilot autonomy is no longer available in the dashboard.
