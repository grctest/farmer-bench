# Roller - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-21-roller.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Not supported** - the crust problem is visible (crust loss, emerged plants and the replant trigger are shown), but there is no way to run the roller from the dashboard: `roll` exists only as an engine work-order operation with a five-day post-sowing window, and no action, planner, window indicator or rolling log surfaces it.

## What the prompt asks for

- A "Crust forming" card after planting when the crust index rises, with a window chip (`Roll in the next 2 days`).
- A Rolling Planner with a window indicator (`in window / too early / too late`) and a before/after emergence strip.
- A crust card: a simple index and a plain explanation (`A hard crust traps seedlings`).
- An honest out-of-window pass: it still runs but is labelled `little benefit - outside the crusting window`.
- Wrong crop or stage refused or clearly consequential, never silently ignored.
- No fake calibration or invented settings for the roller.
- Wear, service, breakdown, repair and lay-up on one asset page, with a second owned unit handled without duplicating a shop row.
- Every pass traceable to the crop outcome in a rolling log.
- Guided Farm teaches the first in-window roll; Manual is the `roll` form; the AI cockpit shows the crust index at decision time, the window, acres, fuel and the stand forecast.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Crust problem visible | partial | partial | partial | Stand card shows crust loss, emerged plants and the replant badge (`field-stand-card.tsx:187-236`); crust chip on the crop desk (`crop-plan.ts:90-97`); values published at `observe-views.ts:3230-3240` |
| Crust-forming card with window chip | no | no | no | No crust card and no window chip; the stand card never mentions rolling |
| Roll action | no | no | no | `roll` is a work-order operation (`work-orders.ts:80`) but no action-catalog definition targets it; `till` fixes `operation: till` (`action-catalog.ts:54-63`), and fixed args override raw JSON (`action-catalog.ts:1302-1306`) |
| Rolling Planner with window indicator | no | no | no | No planner; the window constant is engine-side (`ROLL_WINDOW_DAYS = 5`, `timing-curves.ts:1153`) |
| Before/after emergence strip | no | no | no | Stand card lists current values only (`field-stand-card.tsx:206-237`) |
| Out-of-window pass honestly labelled | partial | partial | partial | The engine refuses a late activation with `ROLL_WINDOW_CLOSED` and the window days (`registry-work-order-activation.ts:230-260`); nothing in the UI explains it |
| Wrong crop/stage refused with a reason | partial | partial | partial | Engine rules in `crop-operations.ts:2155-2290`; no UI explanation |
| No fake calibration control | yes | yes | yes | No roller settings are drawn; `configure_machine` exposes general ballast but no roller effect (`input-schema-fallbacks.json`) |
| Asset page (wear, service, repair, lay-up) | partial | partial | partial | Machine dossier (`equipment-desk.tsx:758-1074`); `repair_machine` (`action-catalog.ts:520`); lay-up specialist form |
| Second owned unit does not duplicate a row | partial | partial | partial | Holdings list comes from `context.machines` (`equipment-desk.tsx:308-309`); no shop compare card for duplicates |
| Rolling log with window and result | no | no | no | `lastRollYearIndex/Day` is stored (`zone-commit.ts:177-190`) but never shown; field history is seasons only (`protocol.ts:1062-1080`) |

Legend: yes = the mode exposes the task end to end; partial = an action exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The verb is unreachable. `roll` is in `WORK_ORDER_OPERATIONS` (`work-orders.ts:80`) and has real settlement logic - crust-breaking only inside the post-sowing window, single-use per stand, pre-plant roll explicitly legal, wet ground capping emergence (`crop-operations.ts:2155-2290`) - but no `GameActionDefinition` maps to it. The four `start_work_order` definitions are till, stone pick, weeder and row hoe, each with fixed args (`action-catalog.ts:54-93`), and `planGameAction` applies fixed args after raw JSON (`action-catalog.ts:1302-1306`), so even the expert editor cannot produce `operation: roll`.
- The diagnosis is disconnected from the fix. The stand card shows `Crust loss 24%` and `High crust loss` (`field-stand-card.tsx:187-236`), but its only action is `Replant this field` (`field-stand-card.tsx:241-256`) - the worst outcome - while the cheap timely fix is invisible.
- The window is a hidden rule. The engine refuses a late activation with `ROLL_WINDOW_CLOSED` and returns `windowStartDay`, `windowEndDay` and `windowDays` (`registry-work-order-activation.ts:230-260`), and the settlement has its own in-window check (`crop-operations.ts:2166-2178`). A player who rolls on day 6 gets a refusal with no visible countdown beforehand.
- No forecast or strip: the stand card has a weather outlook (`field-stand-card.tsx:133-154`) but no emergence forecast before/after a roll.
- No honest low-benefit label: a pass that settles residue but misses the window is explained only by an engine notice (`crop-operations.ts:2274-2283`), not by a pre-commit preview.
- The roller asset page has no roller-specific truth: it inherits the generic machine dossier with condition, hours, fuel, service and calibration sections - and a calibration table that has no `roller` kind, so it is empty, which is correct but unexplained.
- No rolling log and no second-unit handling; the shop compare card does not exist for implements.

## Proposed UX

- **Crust forming card** on a planted field when crust loss rises: `Surface crusting - emergence at risk`, crust loss with a small band meter, and a window chip `Roll in the next 2 days` (or `Window closed · 3 days ago`). Two actions: `Roll this field` and `Check the stand`.
- **Rolling Planner**, three steps:
  1. **Field** - rows with crust loss, crop stage, days since planting, moisture/trafficability, and the window state.
  2. **Setup** - machine, operator, tractor; no invented speed or ballast unless the engine models it (the honest-roller rule), with a note `The roller has no live settings beyond the engine's crust model`.
  3. **Review** - the before/after emergence strip, acres, hours, diesel, cost, and the primary `Roll`.
- **Window indicator** as a three-state band (`too early` / `in window` / `too late`) with words and an icon, derived from the engine-published window, never from a UI constant.
- **Before/after emergence strip**: two small bars (`Stand forecast 24,100 -> 27,900 plants/ac`) with the reason (`Crust relieved before emergence`), labelled forecast.
- **Out-of-window review line**: `Little benefit - outside the crusting window` with the window dates and a `Roll anyway` secondary that confirms the low-benefit consequence.
- **Wet-ground refusal**: `Soil is too wet - rolling now caps the surface`, with the next window.
- **Roller asset page**: condition ring, hours, service marker, attached tractor, repair quote and lay-up in one card; an explicit line `No calibration for a roller - nothing to set`.
- **Shop card** for the roller that lists owned units by id and lets the player name a second unit instead of silently duplicating a row.
- **Rolling log** per field: day, days after planting, in-window yes/no, acres, fuel, crust loss before/after, stand forecast before/after, and the stand check result.
- **AI cockpit rolling row**: crust index at decision time, window state, acres, fuel and the resulting stand forecast, so an out-of-window model pass is visible as such.

## Data and server needs

- Add a `roll` action definition (target field, `machine_id`/`operator` extras) and a planner, or expose `operation` as a real selector on a renamed `start_work_order` action.
- Publish the roll window per field from the engine (planting day + `ROLL_WINDOW_DAYS`, and whether the stand has already been rolled) instead of duplicating the constant in the UI.
- Name the roll dry-run lines: `acres`, `hours`, `dieselL`, `costCents`, `inWindow`, `crustLossAfter`, `standForecastBefore/After`, `residueAfter`, `singleUseRemaining`.
- Surface `lastRollYearIndex/Day` and the single-use-per-stand state from the field (`zone-commit.ts:177-190`; `crop-operations.ts:2168-2180`).
- Carry the `ROLL_WINDOW_CLOSED` fields (`windowStartDay`, `windowEndDay`, `windowDays`, `enablingTool`) from `registry-work-order-activation.ts:243-259` into the review card.
- Persist a rolling log or extend field history (`protocol.ts:1062-1080`).

## Accessibility

- The planner is fully keyboard operable; the primary `Roll` follows the preview and the window indicator precedes the settings.
- The window indicator uses words and icons, not color alone; the emergence strip has a text summary.
- Units are shown (`ac`, `h`, `L`, `hp`, `m`), the crust index is explained in plain language, and money uses separators.
- Reduced motion removes field-map animation and keeps the final bars and numbers; sound is opt-in.

## Player mental model and learnability

- **Prerequisites:** the student has planted a field and knows seedlings must break through the surface.
- **Likely misconception:** any roll helps, or more rolling is better. The window matters more than the pass, and out-of-window passes give little benefit.
- **First success:** roll a crusted field inside the window and watch the emergence forecast improve.
- **Teaching order:** what crusting does, the window, the before/after strip, then the asset page.
- **Safe practice:** an out-of-window pass is labelled low-benefit before it runs, and a rejected pass does not double-roll or double-charge.

## Usability risks

- **Rolling outside the window** - prevention: the window indicator says too early / in window / too late before confirm; recovery: the result is honestly labelled `little benefit - outside the crusting window`.
- **Rolling the wrong crop or stage** - prevention: refused or clearly consequential with a reason; recovery: the field card shows why.
- **Looking for a calibration control that does nothing** - prevention: none is drawn, and the asset page explains why; recovery: the page states the roller has no live settings.
- **Expecting a guaranteed stand gain** - prevention: the strip is labelled a forecast; recovery: the stand check after emergence shows the result.
- **Assuming a second roll is free** - prevention: the planner shows the single-use-per-stand state; recovery: the review line says the establishment leg is already claimed.

## Emotional experience and pacing

- **Before:** concern - the surface is crusting and the seedlings are trapped.
- **During:** a quick, careful, well-timed action.
- **After:** quiet satisfaction as the forecast improves.
- **Peak and ending:** the emergence forecast rising is the peak; the stand check is the ending. Remove the regret of a mistimed pass by showing the window before the choice.

## Juice and feedback moments

- **Crust relieved** (level 2): the crust index falls and the emergence bars widen; reduced motion: final bars; sound: roller hum, opt-in.
- **Window indicator** (level 1): the band marker moves from amber to green; reduced motion: text only; sound: none.
- **Out-of-window result** (level 1): a low-benefit note is recorded in the log; reduced motion: same; sound: none.
- **Second unit owned** (level 1): the shop card lists owned units rather than duplicating a row; reduced motion: same; sound: none.

## Open questions

- Is the crusting window observable from the field card, or does the student need a tooltip to know when to roll?
- Should an out-of-window pass ever be blocked, or is honest labelling enough?
- Does owning a second roller ever matter, or is one enough?

## Acceptance criteria

- [ ] A student can roll a crusted field and see the emergence benefit without reading JSON or a tool name.
- [ ] The window (too early / in window / too late) is visible before confirming.
- [ ] An out-of-window pass is honestly labelled as low-benefit.
- [ ] No fake calibration control is shown for the roller.
- [ ] Fuel, hours, condition and cash change exactly once per pass.
- [ ] The rolling log records the window and the result.
- [ ] Retrying a rejected pass does not double-charge or double-roll.

## Core dependencies (out of scope)

- The exact crusting, emergence and stand math, fuel burn and crop response are engine-owned.
- Working width and tractor requirement come from the catalog (75 hp, 6.1 m).
- Any roller-specific setting (ballast, speed) should appear only if the engine models it.
- Repair quotes, downtime and auction economics are engine numbers.
