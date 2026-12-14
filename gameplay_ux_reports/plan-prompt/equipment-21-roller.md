# Roller - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-21-roller.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the guided `Roll a field` action now exists, but the window indicator and rolling log are absent: the field observation publishes no planting day (only alfalfa `standAgeYears`), the equipment desk has no roller-specific surface, and the roll window only appears as an activation refusal.

## What the prompt asks for

- A "Crust forming" card after planting when the crust index rises, with a window chip (`Roll in the next 2 days`).
- A Rolling Planner: field picker with crust index, crop stage, moisture, trafficability; a window indicator (`too early` / `in window` / `too late`); a preview of emergence gain, fuel, hours and cost.
- A crust card with a plain explanation (`A hard crust traps seedlings`) and a before/after emergence strip labelled as a forecast.
- An out-of-window pass that still runs but is honestly labelled `little benefit - outside the crusting window`.
- Wrong crop or stage refused or clearly consequential, never silently ignored; wet ground refused with a reason.
- No fake calibration or invented roller settings.
- Wear, service, breakdown, repair and winter lay-up on one roller asset page; a second owned unit listed rather than duplicating a shop row.
- A rolling log by field that records the window and the result, so every pass is traceable to the crop outcome.
- Guided teaching of the first in-window roll; the `roll` form in Manual; an AI cockpit rolling view with crust index at decision time, window, acres, fuel and stand forecast.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Roll a field | yes | yes | yes | `Roll a field` definition (`action-catalog.ts:74-85`), grouped under Crops (`GameScreen.tsx:420-452`); Manual tool form (`PlayScreen.tsx:794-830`); `start_work_order` (`scheduler.ts:340-366`) |
| Crust problem visible | partial | partial | partial | Stand card shows crust loss, emerged plants and the replant badge (`field-stand-card.tsx:187-236`); stress chip (`crop-plan.ts:90-97`); published fields (`observe-views.ts:3242-3251`); Manual only through raw tool output |
| Crust-forming card with window chip | no | no | no | The stand card never mentions rolling (`field-stand-card.tsx:156-266`) |
| Window indicator before confirm | no | no | no | Window constant is engine-only (`timing-curves.ts:1153`); no planting day is published (`observe-views.ts:2743-2791`) |
| Planner preview (acres, hours, diesel, cost, crust relief, emergence gain) | partial | partial | partial | Preview stage exists (`action-dialog.tsx:249-275`; `manager.ts:704-773`) but the plan carries passes, distance and hours only (`physics.ts:20-27`) |
| Before/after emergence strip | no | no | no | Stand card lists current values only (`field-stand-card.tsx:206-237`) |
| Out-of-window pass honestly labelled | partial | partial | partial | Activation refuses a late roll with window data (`registry-work-order-activation.ts:230-261`); settlement notice (`crop-operations.ts:2271-2284`); no UI copy for the code (`language.ts:3-31`; `outcome-banner.tsx:20-32`) |
| Wrong crop/stage or wet ground refused with a reason | partial | partial | partial | Settlement rules (`crop-operations.ts:2163-2184`); traffic gate at creation (`registry-work-orders.ts:656`); traffic chip (`crop-plan.ts:99-109`); no roller-specific explanation |
| No fake calibration control | yes | yes | yes | Roller has no calibration kind (`calibration.ts:47-60`; `machinery-logistics.ts:94-107`); the desk prints an empty calibration table (`equipment-desk.tsx:1047-1094`) |
| Roller asset page (wear, service, attach, repair, lay-up) | partial | partial | partial | Generic machine dossier (`equipment-desk.tsx:826-1130`); repair action (`action-catalog.ts:532-538`); attach via `configure_machine` (`machinery-configure.ts:37`); lay-up tool (`machinery-logistics.ts:1564-1572`) |
| Second owned unit does not duplicate a row | partial | partial | partial | Equipment shop tab only opens `buy-machine` (`shop-dialog.tsx:124-133`); "Shop compare" is repair quotes (`equipment-desk.tsx:1261-1338`; `machine-dossier.ts:821-844`) |
| Rolling log with window and result | no | no | no | Roll stamps `lastRollYearIndex/Day` (`zone-commit.ts:177-186`) but nothing publishes it; field history is seasons only (`protocol.ts:1080-1091`); office records are generic work-order records (`records.ts:190-249`) |
| AI cockpit rolling job view | no | no | no | The AI screen is a generic log/timeline of the job (`AIScreen.tsx:806-850`) |
| Guided teaching of the first roll | no | n/a | n/a | Objectives stop at plant/tend/harvest/sell (`tutorial.ts:70-106`); glossary explains emergence but has no roller entry (`glossary.ts:38-42`) |

Legend: yes = the mode exposes the task end to end; partial = an action or value exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **The diagnosis has no timely fix beside it.** The stand card shows `Crust loss 24%` and `High crust loss` but its only button is `Replant this field` (`field-stand-card.tsx:187-236`, `field-stand-card.tsx:241-256`); `Roll a field` lives in the Crops chore group (`GameScreen.tsx:420-452`), away from the field it treats.
- **The window cannot be displayed.** The field observation publishes no planting day or year (`observe-views.ts:2743-2791`); `standAgeYears` exists only for alfalfa (`observe-views.ts:2790-2807`; `observe.ts:1013`); `ROLL_WINDOW_DAYS` is engine-side (`timing-curves.ts:1153`) and first surfaces in the activation refusal (`registry-work-order-activation.ts:245-259`).
- **The field picker carries no decision information.** `fieldTargets` reads top-level `cropId`, `crop` and `stage` (`action-catalog.ts:963-978`), but the observation nests `crop: { id, stage }` (`observe.ts:1001-1004`), so the target select shows bare ids (`action-dialog.tsx:153-185`).
- **The machine picker is not capability-aware.** `machineId` offers every machine (`entity-options.ts:46-53`) and defaults to the first (`action-catalog.ts:1285-1291`); roller capability is checked only later at activation (`machine-capability.ts:566-594`).
- **The guided action creates a proposed order, not a scheduled pass.** `start_work_order` calls `createOperationWorkOrder` (`scheduler.ts:352-366`), which builds a work order without `machineId` or `operatorId` (`registry-work-orders.ts:1101-1120`); activation is a specialist tool hidden from the guided groups (`GameScreen.tsx:263-267`; `tool-index-dialog.tsx:86-110`).
- **The preview shows geometry, not the roller's effect.** The preview flattens the order data (`manager.ts:749-755`), whose plan is passes, distance, area rate and time (`physics.ts:20-27`); there is no diesel, cash, crust relief or emergence forecast.
- **No post-pass trace.** The pass stamps `lastRollYearIndex/Day` (`zone-commit.ts:177-186`; `crop-operations.ts:2257-2267`) but neither the field nor field history publishes it (`protocol.ts:1080-1091`); the work-order observation drops terminal orders (`observe-views.ts:4193-4194`).
- **The refusal is barely explained.** `ROLL_WINDOW_CLOSED` has no plain-language entry (`language.ts:3-31`), is not a held code (`outcome-banner.tsx:20-32`), and its `windowStartDay`, `windowEndDay` and `windowDays` are never rendered - only the code and the `manage_work_windows` next step (`outcome-banner.tsx:221-236`).
- **Calibration is empty but unexplained.** The desk prints "No calibration stamps reported for this machine." (`equipment-desk.tsx:1051-1055`) although a roller is deliberately not calibratable (`machinery-logistics.ts:94-107`).
- **No roller shop card.** The equipment tab is one `Buy machinery` button (`shop-dialog.tsx:124-133`), and the desk's "Shop compare" compares repair quotes, not new/used/lease units (`machine-dossier.ts:821-844`).

## Proposed UX

- **Crust card** on the planted field when crust loss rises: `Surface crusting - emergence at risk`, a crust-loss band meter, `A hard crust traps seedlings` in plain words, and a window chip `Roll in the next 2 days` or `Window closed - 3 days ago`. Actions: `Roll this field` and `Check the stand`.
- **Rolling Planner** opened from that card, three steps:
  1. **Field** - rows with field id, crop and stage, crust loss, days since planting, moisture/trafficability, and the window state; the currently selected field first.
  2. **Setup** - roller (only roll-capable machines), tractor power unit, operator; a note `The roller has no live settings beyond the engine's crust model` and no invented speed or ballast.
  3. **Review** - the before/after emergence strip, acres, hours, diesel, cost, single-use state, and the primary `Roll` button.
- **Window indicator** as a three-state band (`too early` / `in window` / `too late`) with words and an icon, derived from engine-published planting day and window days, never from a UI copy of the constant.
- **Before/after emergence strip**: two small bars (`Stand forecast 24,100 -> 27,900 plants/ac`) with the reason (`Crust relieved before emergence`) and a `forecast` label.
- **Out-of-window review line**: `Little benefit - outside the crusting window` with the window day range and a secondary `Roll anyway` when the engine allows it; when activation will refuse, say so before the click.
- **Wet-ground line**: `Soil is too wet - rolling now caps the surface`, with the next dry window.
- **Post-pass strip** on the field card: crust loss before -> after, stand forecast before -> after, and `in window` / `outside window`, followed by a stand check later.
- **Rolling log** per field: day, days after planting, in-window yes/no, acres, diesel, crust before/after, stand forecast before/after, and the stand-check result.
- **Roller asset page line**: condition ring, hours, service marker, attached tractor, repair quote and lay-up in one card, plus `No calibration for a roller - nothing to set`.
- **Shop card** for the roller that lists owned units by id and lets the player name a second unit instead of silently duplicating a row.
- **AI cockpit rolling row**: crust index at decision time, window state, acres, fuel and the resulting stand forecast, so an out-of-window model pass is visible as such.

## Data and server needs

- Publish per-field roll timing from the engine: `plantingDay`, `plantingYear` (or `daysAfterPlanting`), `lastRollDay/YearIndex`, and `rollLegAvailable` - today only alfalfa `standAgeYears` is published (`observe-views.ts:2790-2807`).
- Name the roll dry-run lines instead of relying on the generic flatten: `acres`, `hours`, `dieselL`, `costCents`, `inWindow`, `crustLossBefore/After`, `standForecastBefore/After`, `singleUseRemaining`.
- Carry the `ROLL_WINDOW_CLOSED` payload (`daysAfterPlanting`, `windowStartDay`, `windowEndDay`, `windowDays`, `enablingTool`) into the review card (`registry-work-order-activation.ts:249-257`).
- Expose `trafficable` and `trafficabilityReason` in the planner - both are already in the field observation (`observe-views.ts:2751-2754`; `observe-views.ts:2950`).
- Filter machine options by the roller catalog capability `roll` (`equipment.json:555-580`) rather than listing every machine.
- Persist or project a rolling log, or extend field history beyond seasons (`protocol.ts:1080-1091`); `lastRoll*` is already persisted (`field-state.ts:195-196`).

## Accessibility

- The planner is fully keyboard operable; the window indicator precedes the machine and operator inputs, and the primary `Roll` follows the review.
- The window indicator uses words and an icon, never colour alone; the emergence strip has a text summary such as `24,100 to 27,900 plants/ac`.
- Units are always shown (`ac`, `h`, `L`, `hp`, `m`), the crust index is explained in plain language, and money uses separators.
- Reduced motion removes field-map animation and keeps the final bars and numbers; sound (roller hum) is opt-in.
- Refusals keep the entered values on screen and focus the refusal message, so a retry does not re-enter the plan.

## Player mental model and learnability

- **Prerequisites:** the student has planted a field and knows seedlings must break through the surface.
- **Likely misconception:** any roll helps, or more rolling is better. The window matters more than the pass, and the roll leg is single-use per stand (`crop-operations.ts:2163-2182`).
- **First success:** roll a crusted field inside the window and watch the emergence forecast improve.
- **Teaching order:** what crusting does, the window, the before/after strip, then the asset page and the log.
- **Safe practice:** an out-of-window pass is labelled low-benefit before it runs, and a rejected pass does not double-roll or double-charge.

## Usability risks

- **Rolling outside the window** - prevention: the window indicator says too early / in window / too late before confirm; recovery: the refusal names the window days and the next pass.
- **Choosing the wrong machine** - prevention: the roller picker only lists roll-capable machines with their hp; recovery: the activation refusal (`IMPLEMENT_INCOMPATIBLE`) is translated and links back to the planner (`machine-capability.ts:566-594`).
- **Expecting a guaranteed stand gain** - prevention: the strip is labelled a forecast; recovery: the stand check after emergence shows the result.
- **Looking for a calibration control that does nothing** - prevention: none is drawn, and the asset page says why; recovery: the page states the roller has no live settings.
- **Assuming a second roll helps again** - prevention: the planner shows the single-use state; recovery: the review line says the establishment leg is already claimed (`crop-operations.ts:2179-2183`).

## Emotional experience and pacing

- **Before:** concern - the surface is crusting and the seedlings are trapped.
- **During:** a quick, careful, well-timed action with a calm review screen.
- **After:** quiet satisfaction as the crust index falls and the forecast improves.
- **Peak and ending:** the emergence forecast rising is the peak; the stand check is the ending. Remove the regret of a mistimed pass by showing the window before the choice.

## Juice and feedback moments

- **Crust relieved** (level 2): the crust index falls and the emergence bars widen; reduced motion: final bars; sound: roller hum, opt-in.
- **Window indicator** (level 1): the band marker moves from amber to green; reduced motion: text only; sound: none.
- **Out-of-window result** (level 1): a low-benefit note is recorded in the log; reduced motion: same; sound: none.
- **Second unit owned** (level 1): the shop card lists owned units rather than duplicating a row; reduced motion: same; sound: none.

## Open questions

- Is the crusting window observable from the field card, or does the student need a tooltip to know when to roll?
- Should an out-of-window pass ever be blocked, or is honest labelling enough - given activation already refuses a late pass (`registry-work-order-activation.ts:245-259`)?
- Does owning a second roller ever matter, or is one enough?

## Acceptance criteria

- [ ] A student can roll a crusted field and see the emergence benefit without reading JSON or a tool name.
- [ ] The window (too early / in window / too late) is visible before confirming.
- [ ] An out-of-window pass is honestly labelled as low-benefit (or refused with the window days, never silently).
- [ ] No fake calibration control is shown for the roller.
- [ ] Fuel, hours, condition and cash change exactly once per pass.
- [ ] The rolling log records the window and the result.
- [ ] Retrying a rejected pass does not double-charge or double-roll.
- [ ] The field picker shows crust loss and the machine picker shows only roll-capable units.

## Core dependencies (out of scope)

- The exact crusting, emergence and stand math, fuel burn and crop response are engine-owned (`crop-operations.ts:2155-2299`).
- Working width and tractor requirement come from the catalog (`equipment.json:555-580`: 75 hp, 6.1 m).
- Any roller-specific setting (ballast, speed) should appear only if the engine models it.
- Repair quotes, downtime and auction economics are engine numbers.

## Progress (2026-12-13)

- **Ledger:** Partially supported · open (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - dealer browser/compare
  - machine identity page
  - calibration state
- **Still open** (this report's own Gaps):
  - **The diagnosis has no timely fix beside it.** The stand card shows `Crust loss 24%` and `High crust loss` but its only button is `Replant this field` (`field-stand-card.tsx:187-236`, `field-stand-card.tsx:241-256`); `Roll a field` lives in the Crops chore group (`GameScreen.tsx:420-452`), away from the field it treats. - still open
  - **The window cannot be displayed.** The field observation publishes no planting day or year (`observe-views.ts:2743-2791`); `standAgeYears` exists only for alfalfa (`observe-views.ts:2790-2807`; `observe.ts:1013`); `ROLL_WINDOW_DAYS` is engine-side (`timing-curves.ts:1153`) and first surfaces in the activation refusal (`registry-work-order-activation.ts:245-259`). - still open
  - **The field picker carries no decision information.** `fieldTargets` reads top-level `cropId`, `crop` and `stage` (`action-catalog.ts:963-978`), but the observation nests `crop: { id, stage }` (`observe.ts:1001-1004`), so the target select shows bare ids (`action-dialog.tsx:153-185`). - still open
  - **The machine picker is not capability-aware.** `machineId` offers every machine (`entity-options.ts:46-53`) and defaults to the first (`action-catalog.ts:1285-1291`); roller capability is checked only later at activation (`machine-capability.ts:566-594`). - still open
  - **The guided action creates a proposed order, not a scheduled pass.** `start_work_order` calls `createOperationWorkOrder` (`scheduler.ts:352-366`), which builds a work order without `machineId` or `operatorId` (`registry-work-orders.ts:1101-1120`); activation is a specialist tool hidden from the guided groups (`GameScreen.tsx:263-267`; `tool-index-dialog.tsx:86-110`). - still open
  - **The preview shows geometry, not the roller's effect.** The preview flattens the order data (`manager.ts:749-755`), whose plan is passes, distance, area rate and time (`physics.ts:20-27`); there is no diesel, cash, crust relief or emergence forecast. - still open
  - **No post-pass trace.** The pass stamps `lastRollYearIndex/Day` (`zone-commit.ts:177-186`; `crop-operations.ts:2257-2267`) but neither the field nor field history publishes it (`protocol.ts:1080-1091`); the work-order observation drops terminal orders (`observe-views.ts:4193-4194`). - still open
  - **The refusal is barely explained.** `ROLL_WINDOW_CLOSED` has no plain-language entry (`language.ts:3-31`), is not a held code (`outcome-banner.tsx:20-32`), and its `windowStartDay`, `windowEndDay` and `windowDays` are never rendered - only the code and the `manage_work_windows` next step (`outcome-banner.tsx:221-236`). - still open
  - **Calibration is empty but unexplained.** The desk prints "No calibration stamps reported for this machine." (`equipment-desk.tsx:1051-1055`) although a roller is deliberately not calibratable (`machinery-logistics.ts:94-107`). - _likely addressed - verify_ (wave: "calibration state")
  - **No roller shop card.** The equipment tab is one `Buy machinery` button (`shop-dialog.tsx:124-133`), and the desk's "Shop compare" compares repair quotes, not new/used/lease units (`machine-dossier.ts:821-844`). - _likely addressed - verify_ (wave: "dealer browser/compare")
- **Verification:** 2026-12-13 wave audit; spot-checked in source: no roller-specific card, window indicator or rolling log was found in the equipment desk; `plantingDay`/`plantingYear` are still not published per field.
