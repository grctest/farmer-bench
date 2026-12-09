# The compaction-and-trafficability farmer

## Verdict
Playable with manual fallback. Guided Farm can start field passes and set a tillage system, but it has no trafficability dashboard, no drainage or water-operations actions, no work-window view, and no way to activate the work order that "Prep a field (till)" creates.

## Player loop
- Each day, read trafficability, the reason code, texture, water-filled pore space, compaction, tile/outlet condition and local microclimate.
- Decide wait-or-go before every field pass; if going on marginal ground, use the explicit traffic override and accept extra mud wear/fuel.
- Open fields earlier with tile drainage, outlet control and repairs; choose a tillage system and relieve compaction deliberately.
- Use work windows for spray/harvest/outdoor work, reconcile waiting, lost windows, drainage capital/repair, tillage, fuel/wear and compaction drag against NAV.

## Required actions
Reads: `get_field_status`, `get_drainage_risk`, `get_field_microclimate`, `get_work_order_resume`.
Field passes: `plant_field`, `harvest_field`, `spray_field`, `start_work_order`, `activate_work_order`, `pause_work_order`, `resume_work_order`, `set_resume_conditions`.
Drainage: `install_tile`, `manage_water_ops action=outlet|block|unblock`, `repair_tile`.
Tillage: `set_tillage_system`, `start_work_order operation=till`.
Windows: `manage_work_windows action=read|enable`.
Clock: `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Field status (`get_field_status`) | Button "Check a field" | Yes | Partial: model only, no brief | No trafficability badge on the farm board |
| Drainage risk (`get_drainage_risk`) | No | Yes: Inbox text | Partial | Not surfaced in Guided |
| Microclimate (`get_field_microclimate`) | No | Yes | Partial | No weather/work-window join |
| Plant/harvest (`plant_field`, `harvest_field`) | Buttons with field, machine, operator | Yes | Partial | No pre-pass trafficability warning or override choice in Guided |
| Spray (`spray_field`) | Button with product/rate/machine/operator | Yes | Partial | Same missing gate feedback |
| Start till (`start_work_order operation=till`) | Button "Prep a field (till)": field target only | Yes: operation and full options | Partial | Creates a proposal, but Guided has no "Activate work order" action |
| Activate work order (`activate_work_order`) | No | Yes: work-order picker | Partial | Guided till flow dead-ends |
| Set tillage system (`set_tillage_system`) | Button "Set tillage system": field target only | Yes: policy options | Partial | No policy selector in Guided |
| Install/repair tile (`install_tile`, `repair_tile`) | No | Yes: field picker, cost fields | Partial | No drainage infrastructure list |
| Water ops (`manage_water_ops outlet/block/unblock`) | No | Yes: action picker from declared schema | Partial | No outlet state display |
| Work windows (`manage_work_windows`) | No | Yes | Partial | No window calendar or enable toggle in Guided |

## Critical gaps
- **No trafficability decision surface.** The wait-or-go decision is the persona's whole edge, yet the field card shows no wet/dry state, reason or override path.
- **Guided till dead-ends.** `start_work_order` creates a work order; activation is only in Manual, so a Guided player cannot complete the pass. The plan queue can batch the proposal but has no `activate_work_order` entry either.
- **No drainage infrastructure view.** Tile condition, outlet state, effective coefficient, blowout risk and repair cost are only readable through raw tools.
- **No work-window calendar.** Windows for spray/harvest/outdoor work cannot be seen or enabled in Guided.
- **Guided forms lack the strategy knobs.** `set_tillage_system` renders only the field target; machine/implement choices for passes are limited to a fixed extra list.
- **Compaction is not priced in the UI.** The engine increments compaction; there is no before/after estimate of yield drag versus operation cost.
- **AI cockpit cannot be briefed** with the restraint strategy.

## Recommended UX
- Add a **Field conditions** row per field: trafficability (go/caution/no-go), reason, WFPS, compaction, tile/outlet status, work window, and a "Pass anyway" override with a cost warning.
- Put the work-order lifecycle in Guided: after starting a pass, show the queued order with "Activate", "Pause", "Resume", "Cancel".
- Add a **Drainage** card: tiles by field, condition, outlet state, blowout risk, install/repair buttons with quoted cost.
- Add a **Work windows** strip (today + 7 days) with enable toggles for spray/harvest/outdoor.
- Show a compaction/yield-drag estimate beside tillage and pass choices.
- Add a strategy-brief field to AI cockpit jobs.

## Priority
P0: trafficability gate feedback and work-order activation in Guided. P1: drainage card and work-window calendar. P2: compaction cost estimate and AI brief.

## Acceptance script
1. Start a Guided farm. Confirm no drainage, water-ops or work-window action exists and no trafficability badge is shown.
2. Click "Prep a field (till)" and confirm only a field is chosen; after submit, confirm there is no activation button in Guided.
3. Switch to Manual, run `get_drainage_risk` and `get_field_microclimate` for a wet field.
4. Search `start_work_order`, set operation `till`, submit, then search `activate_work_order`, pick the order and activate it; confirm the pass completes.
5. Install or repair a tile, set the outlet, and confirm the field's drainage risk changes the next day.
6. Try a spray on a non-trafficable field and confirm the refusal names the reason; retry with `trafficOverride` and confirm the extra wear/fuel.
7. Confirm the AI cockpit has no strategy-brief input.

## Core dependencies (out of scope)
- `compactionUplift` is a state increment, not a price; any cost must come from actual operation/fuel/wear settlement (engine-owned).
- Opening-scenario/ruleset selection and fixed-seed entry are not available in human modes.
