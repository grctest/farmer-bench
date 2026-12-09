# The resilient-power and automation farmer

## Verdict
Playable with manual fallback: power, automation, infrastructure and resume tools are all reachable in Manual, but Guided Farm has no utilities panel, rules editor, asset table or work-order activation, so uptime engineering is expert-only.

## Player loop
1. Read grid state, generator capacity/fuel, installed load, automation assets, service deadlines and next enabling tools.
2. Buy a generator transfer switch, report outages, refuel, and keep critical load covered.
3. Set irrigation timers and standing Night rules; activate the resulting work orders.
4. Across carry-over, preserve rules and assets; resume paused orders only after revalidation.
5. Value automation and sensors in NAV; inspect and repair infrastructure.
6. Repeat outages and compare with a no-backup control.

## Required actions
- Orientation: `get_power_status`, `get_automation_status`, `get_infrastructure_status`, `get_machinery_status`.
- Power: `buy_automation assetKind=generator_auto_transfer`, `report_grid_outage`, `refuel_generator`.
- Automation: `set_automation ruleType=irrigation_timer`, `buy_automation assetKind=irrigation_controller`, `activate_work_order`.
- Carry-over: `get_work_order_resume`, `set_resume_conditions`, `resume_work_order`.
- Capital: `buy_automation`, `buy_sensor`, `get_nav_breakdown`.
- Failure drills: `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `get_bin_safety_status`, irrigation/housing tools.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| `get_power_status` | Missing | Yes (read-only) | Job only | No grid/generator/load panel |
| `get_automation_status` | Missing | Yes | Job only | No rule or asset list |
| `get_infrastructure_status` | Missing | Yes | Job only | No infrastructure table |
| `buy_automation` / `buy_sensor` | Missing | Yes, enum asset kinds | Job only | No purchase flow |
| `report_grid_outage` / `refuel_generator` | Missing | Yes, free-text ids | Job only | No outage or fuel action |
| `set_automation` | Missing | Yes (schema form) | Job only | No rules editor |
| `activate_work_order` | Missing | Yes, work-order picker exists | Job only | Guided can create only a till order and never activate it |
| `get_work_order_resume` / `set_resume_conditions` / `resume_work_order` | Missing | Yes | Job only | No carry-over tray |
| `inspect_infrastructure_asset` / `repair_infrastructure_asset` | Missing | Yes, free-text ids | Job only | No inspect/repair actions |
| `get_bin_safety_status` | Missing | Yes (inbox) | Job only | No storage-risk card |

## Critical gaps
1. **No utilities surface in Guided.** The catalog (`src/_astro/src/game/action-catalog.ts:41`) has no power, automation, infrastructure or resume action; `start_work_order` is fixed to `operation: 'till'` (`action-catalog.ts:52-61`) and `activate_work_order` is absent entirely.
2. **Work orders are inert in Guided.** Orders can be created but not listed, activated or cancelled; the Manual work-order list is read-only text (`src/_astro/src/islands/PlayScreen.tsx:607-611`).
3. **No automation rules editor.** `set_automation` is a raw schema form with rule-type enums but no explanation of thresholds, affected assets or Night behavior.
4. **No asset inventory.** Generators, controllers, sensors and infrastructure assets are not session entities (`PlayScreen.tsx:239-274`), so every id is typed by hand.
5. **No outage drill or fuel status.** The player cannot see grid state, load coverage or generator fuel before an outage.
6. **No carry-over view.** Paused orders, resume conditions, stale cancellations and sunk cost are invisible outside raw tool calls.
7. **The Shop dialog is unreachable.** `ShopDialog` is mounted but never opened (`src/_astro/src/islands/GameScreen.tsx:112`, `:760-769`), so the equipment shortcut for generators/controllers is dead.
8. **The AI cockpit is generic** and cannot run or steer this persona (`src/_astro/src/islands/AIScreen.tsx`).

## Recommended UX
1. Add a **Utilities** card to Guided: grid status, generator capacity/fuel/condition, installed load coverage, and Report outage / Refuel actions.
2. Add an **Automation** list: rules with type, threshold, linked asset, active/paused state; Create, Edit, Pause.
3. Add an **Infrastructure** table: asset, kind, condition, service due, failed effect; Inspect and Repair actions.
4. Add a **Carry-over** tray: paused work orders, resume conditions, revalidation result, Resume/Cancel.
5. Put Activate/Cancel on every queued work order and show the prerequisite when blocked.
6. Expose power, automation, sensor and infrastructure ids as entity options in Manual.
7. Surface bin-safety and storage shrink risks as alert cards with next actions.

## Priority
P1 - High. The persona exists to keep systems running, yet Guided cannot even see them; all tools exist, so this is mostly UI composition.

## Acceptance script
1. Start a fixed-seed 365-day farm.
2. Guided: open Utilities and verify grid status, generator fuel and load coverage.
3. Buy a transfer switch, report an outage and verify critical load stays covered; refuel and verify the ledger cost.
4. Create an irrigation-timer rule, verify it proposes a work order, and activate it.
5. Pause an order, advance the day, open Carry-over, revalidate conditions and resume it.
6. Inspect a failed pump, repair it, and verify irrigation is unblocked.
7. Check NAV before/after automation purchases and verify no double count.
8. Manual: confirm power/automation/asset pickers exist.
9. AI: launch a generic run and confirm no resilience-persona configuration or live control exists.

## Core dependencies (out of scope)
- M-39-1: `generatorUsable` is false whenever `automationAssets` exists without a live `generator_auto_transfer` asset (Medium).
- The `get_power_status` installed-switch condition is reported fixed; do not re-report.
- All required tools exist in `TOOL_REGISTRY`.
