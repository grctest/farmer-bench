# The solo do-it-yourself farmer (no employees)

## Verdict
**Playable with manual fallback.** Every solo-owner tool exists, but owner hours, fatigue, rest days and work-order recovery have no dashboard, and Guided exposes only a sliver of the work-order lifecycle.

## Player loop
Never hire: create work orders, bind the owner as operator, work within owner hours, rest when fatigued, resume after weather or repair, advance phases/days, sell product and repeat, keeping one person's capacity as the hard constraint.

## Required actions
- Orientation: `get_observation`, `get_action_capacity`, `get_owner_status`, `get_work_orders`, `get_profit_levers`.
- Acquisition: `order_input`, `buy_machine`, `lease_machine`, `get_contractor_market` (boundary only).
- Work execution: `start_work_order`, `activate_work_order`, `verify_field`, `manage_*` chores, `end_phase`, `advance_one_day`, `reflect`, `end_day`.
- Rest and resume: `get_work_order_resume`, `set_resume_conditions`, `resume_work_order`, `cancel_work_order`.
- Production and sale: the chosen enterprise's tools plus `sell_product`/`sell_spot`.
- Clock: `end_phase`, `advance_one_day`.

## UX coverage
Manual is the full tool browser; the AI cockpit only launches a separate job. `operator` and implement ids are not entity pickers, so the owner-operator must be typed or auto-bound.

| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Owner status / hours / fatigue | No | Yes - `get_owner_status` into the Inbox | Logs only | No capacity widget in Guided |
| Action capacity / queue | No | Yes - `get_action_capacity`, `get_work_orders` | No | No queue card |
| Start / activate work order | Partial - only `till` | Yes - work-order picker works | No | No activate button in Guided |
| Bind owner as operator | Partial - operator may be left blank on `till` | Partial - `operator` is bare text or a hidden id field; no owner option | No | Owner id is not offered anywhere |
| Pause / resume / cancel order | No | Yes - `resume_work_order`, `cancel_work_order`, resume conditions | No | No paused-order view in Guided |
| Rest / end day / reflection | Partial - Next day only | Yes - advance day/reflection; `end_day`, `reflect` tools | No | No rest-day plan |
| Multi-day advance | Yes - Next day | Yes | Yes | Sleep/advance limits not explained |
| Production chores | Partial - generic catalog | Yes | Generic job only | Persona-specific chores remain Manual |
| Sale | Partial - Sell product | Yes - spot/direct | Generic job only | Crop redirect in Guided |
| Advance | Yes | Yes | Yes | None |

## Critical gaps
- No owner-capacity surface in Guided: hours used, sustainable hours, fatigue, overtime and rest-day state are only available by invoking `get_owner_status` and reading the Inbox.
- Work-order lifecycle is nearly absent from Guided: only `start_work_order` (via Till) is in the catalog; activate, pause, resume, cancel, reorder and resume-condition tools are Manual-only.
- The owner is not an entity option for `operator`/`operatorId`; the id must be typed, and only Guided's generic dialog allows an empty auto-bind.
- `crewHint` suggestions push `hire_worker` even for a no-hire persona, and there is no "solo" run constraint that suppresses them.
- No paused-order recovery panel: pause reason, sunk cost and the specific recovery tool are buried in tool output.
- The Shop is unreachable and no seed/opening scenario can be selected, so a fixed-seed no-hire run cannot be reproduced from the UI.

## Recommended UX
- Add an **Owner capacity** card: hours used/sustainable, fatigue band, overtime, rest-day countdown and a Rest / End day button.
- Add a **Work orders** tray with status, pause reason, resume/cancel buttons and a "Resume conditions" editor.
- Offer "Owner" in the operator picker (and as the default), with machine and implement pickers beside it.
- Add a "Solo (no hiring)" toggle that suppresses crew hints and hides hire suggestions.
- Surface reflection/end-day as explicit Guided actions, not only a Next day button.
- Wire the Shop and add seed/opening-scenario fields.

## Priority
P1 - the persona's defining constraint (owner capacity) is invisible and the work-order recovery loop is Manual-only.

## Acceptance script
1. Start a fixed-seed 365-day session and toggle "Solo (no hiring)".
2. Create a work order and activate it with Owner as operator from a picker.
3. Confirm the owner capacity card shows hours and fatigue after the work.
4. Force a weather pause; confirm the order shows the pause reason and a Resume button.
5. Resume without hiring; confirm crew hints are absent.
6. End the day/reflect and confirm rest restores capacity.
7. Sell the product; confirm cash and NAV post once.

## Core dependencies (out of scope)
- None: `get_owner_status`, `start_work_order`, `activate_work_order`, `resume_work_order`, `set_resume_conditions`, `reflect` and `end_day` are registered.
- The fixed-seed no-hire margin (SOLO-01) lives in `src/farmbench` and is not re-audited here.
