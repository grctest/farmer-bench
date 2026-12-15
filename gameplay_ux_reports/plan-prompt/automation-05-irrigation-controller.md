# Irrigation controller - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/automation-05-irrigation-controller.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the controller exists (1,200,000¢ capital, 90,000¢ annual maintenance, 2 kW, 0.5 h saved, 0.25 h kept, 40-acre pivot gate, `irrigation_timer` rule), pivot uniformity is shown in the Water desk and the irrigation wizard, and the timer really creates an irrigation work order that appears in the Work Orders desk; but the two effects are never presented as two, the threshold/amount are only generic schema fields with no current moisture beside them, and the work order's "needs activation" state is a raw engine sentence rather than a player step.

## What the prompt asks for

- Two separate effects made unmistakable: pivot tuning (uniformity improves each night) and the irrigation timer (threshold + amount -> an irrigation work order).
- Thresholds taught: trigger at a soil-moisture percentage (default 40%) and apply millimetres (default 6).
- The work order the timer creates shown with its status (`needs_activation`, activated, completed).
- Water respected: a run competes with water rights, well capacity and the pivot.
- Upkeep: 2 kW, condition wear, 90,000¢ service.
- An Irrigation card in Holdings, a Field moisture strip on the farm map, an Automation panel with two sub-cards, and a work-order chip in the plan queue.
- Bounded threshold/amount controls with unit chips and a live sentence, the field/pivot binding as a picker, and status in words, never the raw code.
- A run preview with millimetres, field, water volume and availability, and a receipt reporting what was applied.
- Warnings: no pivot, no water, rule unbound, no power, worn out.
- The 40-acre minimum, the asset cap, labour saved/remaining in the crew panel, and resale updating cash and NAV once.
- An empty state naming cost and acre requirement.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Controller card: condition + 10% marker, 2 kW, rule chip, last run | partial | partial | no | asset card `equipment-desk.tsx:2175-2272`; gauge `:2204-2215`; power badge `:2195-2197` |
| Pivot tuning shown as its own effect with uniformity score | partial | partial | no | uniformity gauge `water-desk.tsx:1100-1140`; water-rights row `:1620-1630`; wizard `irrigation-pass-wizard.tsx:817-825`; engine `automation-effects.ts:400-467` |
| "No pivot" warning for tuning | no | no | no | engine note only `automation-effects.ts:418-427`; "No pivot reported." is the Water desk's generic line `water-desk.tsx:1101-1104` |
| Timer sub-card with threshold and amount controls | no | partial | no | generic `set_automation` form (`operations.ts:388-520`); no curated fields in `action-fields.ts`; defaults live in the engine `automation.ts:549`, `:664` |
| Live sentence and current field moisture beside the inputs | no | no | no | soil water lives in the Water planner `water-desk.tsx:1430-1500`; not in the rule form |
| Work order created and shown with its status | partial | partial | no | engine creates it `automation.ts:620-680`; Work Orders desk groups raw status `work-orders-desk.tsx:59-70`, `:281-283`, `:404` |
| "Waiting to activate" in player words | no | no | no | raw reason `needs_activation: WO-... is proposed; call activate_work_order...` `automation.ts:677`, surfaced in the day recap `day-recap-dialog.tsx:127-130` |
| Activate run from the work-order card | partial | partial | no | `activate_work_order` only in the farm-desk needs-you row `farm-desk.tsx:84`; no button in the Work Orders desk |
| Water availability and rights before the run | partial | partial | no | curtailment/rights rows `water-desk.tsx:1600-1630`; engine refuses on power `automation.ts:585-615`; no run preview |
| 2 kW against supply | partial | partial | no | badge `equipment-desk.tsx:2195-2197`; `power-panel.tsx:182-247` |
| Condition wear and 90,000¢ service | partial | partial | no | `equipment-desk.tsx:2198-2215`, `:2241-2255`; prorated repair `automation-assets.ts:533-590` |
| Nightly log of tuning, timer, activation | partial | partial | partial | notices `automation-plan.ts:374-418`; day recap `day-recap-dialog.tsx:91-140` |
| 40-acre gate and cap visible before buying | no | no | no | refusal data only `operations.ts:700-730`; cap header `equipment-desk.tsx:2136-2141` |
| Buy verb with preview and confirmation | no | partial | no | no catalog entry; tool index over `buy_automation` `operations.ts:674-735` |
| Labour saved / still required in the crew panel | partial | partial | no | automation header `equipment-desk.tsx:2154-2159`; not in the People desk |
| Empty state with cost and acre requirement | no | no | no | generic `equipment-desk.tsx:2009-2012` |
| AI threshold choice, work order and uniformity change | no | no | no | trace names tools only `decision-trace-panel.tsx:70-90,135` |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- The two effects are never shown as two. The rule summary says the timer "runs the bound field irrigation... applying the bounded millimetre amount" (`automation-plan.ts:710-712`) and the tuning's engine notice explicitly says it "is separate from the irrigation_timer work order" (`automation-effects.ts:459-462`), but no screen puts the tuning line and the timer line side by side; a player sees one automation card and one generic rule.
- The timer's controls are schema-generated: `set_automation` has no curated fields (`action-fields.ts` has no entry), so trigger and amount render as plain numbers with no unit, no bound, no default, and no current moisture beside them. The engine defaults 40% and 6 mm (`automation.ts:549`, `:664`) but the form never states them.
- The work order reads as raw engine data. The Work Orders desk groups by the engine's status word and prints `order.operation` (`irrigate_run`) and `order.status` (`work-orders-desk.tsx:59-70`, `:110-145`, `:281-283`, `:404`), and the only "needs activation" text is the engine's long tool-facing sentence in the day recap (`automation.ts:677`, `day-recap-dialog.tsx:127-130`).
- There is no Activate button where the work order is read: `activate_work_order` appears only in the farm-desk needs-you row (`farm-desk.tsx:84`), not in the Work Orders desk or the plan queue (`plan-tray.tsx` lists plan entries only).
- No run preview exists: millimetres, field, implied water volume and availability are not shown anywhere before activation; the water rights rows are on a different desk (`water-desk.tsx:1600-1630`).
- The pivot tuning has no "no pivot" warning of its own; the engine note is only in the log, and the Water desk's "No pivot reported." is unrelated (`water-desk.tsx:1101-1104`).
- No field moisture strip exists on the farm map; the farm board field card shows stage and risk chips only (`farm-board.tsx:170-190`), while soil water is in the Water planner table (`water-desk.tsx:1430-1500`).
- The auto-activate setting is invisible: `autoActivateIrrigationEnabled` decides whether the timer's order is activated with a controller and operator (`automation.ts:640-660`) but no UI reads the run config.
- The rule is a raw id on the card (`equipment-desk.tsx:2183-2186`); the plain summary is only in the catalogue (`:2332-2334`).
- No buy entry in the catalog (`action-catalog.ts`), so the 40-acre gate and cap appear only after refusal (`operations.ts:700-730`).
- Labour split is in the automation header only (`equipment-desk.tsx:2154-2159`), not the crew panel.
- No empty state or tutorial beat mentions the controller or the timer (`tutorial.ts`, `hints.ts`, `suggestions.ts`).

## Proposed UX

- **Irrigation controller card** with two sub-cards, never merged:
  - **Pivot tuning**: "Uniformity 84% -> 86% next night", a gauge, the tuned pivot by field name, and a "No pivot assigned - tuning cannot run" warning with an "Assign pivot" verb.
  - **Timer**: a trigger slider 0-100% defaulted to 40, an amount stepper 0-50 mm defaulted to 6, each with a unit chip, and the live sentence "Water when F-003 falls below 40%; apply 6 mm" with the field's current soil water printed beside it.
- **Armed chip** on the timer ("Armed · waits for 40%") and the last work order it created, with its player-word status ("Waiting to activate", "Running", "Done").
- **Work-order card** in the plan queue: field, millimetres, status chip, an Activate button, and the water availability note; the receipt reports millimetres applied, water drawn and the field's new moisture.
- **Run preview** before activation: "6 mm on F-003 - about N water units - water available / not available".
- **Buy dialog**: capital, 2 kW against supply, live 40-acre check, cap, and the two effects explained separately. Receipt: cash settled once and the rule prompt.
- **Bind picker**: field/pivot by name, the rule as "Irrigation timer", defaults visible, never a typed id.
- **Empty state**: "No irrigation controller. Without one you water by hand; a controller costs 1,200,000¢ and needs 40+ irrigated acres."

## Data and server needs

- Publish soil moisture in the same units the timer compares (the engine uses `(1 - waterStress(field.soil)) * 100`, `automation.ts:550-551`) so the input can show the current value beside the threshold.
- Publish the timer defaults and bounds (40%, 6 mm, 0-100, 0-24/0-50) to the form schema or a curated field entry.
- Expose the work order created by a rule, its player-word status, and the activation target on the automation slice or the work-order view.
- Expose the auto-activate run setting, and whether a qualified operator was found.
- Expose the pivot's uniformity and the tuned field name on the controller asset row.
- Fix or publish the last-run join (`observe-views.ts:2748-2751` vs `automation.ts:743`).
- Add `buy_automation` and a richer `set_automation` as catalog actions with pickers and bounded inputs.
- Surface the automation labour split where the crew panel reads labour.

## Accessibility

- Keyboard path: Office -> Equipment -> Automation -> timer fields -> Review -> Confirm; the action dialog traps focus and restores it (`action-dialog.tsx:217-230`).
- Percent and millimetres use tabular figures with units; the card mixes `money()` with bare kW and h/day today (`equipment-desk.tsx:2253`, `:2196`, `:2223`).
- The uniformity and moisture charts need text summaries; both are gauges with numeric labels (`water-desk.tsx:1100-1140`, `:1430-1500`).
- Status must be text + icon; colour is not the only carrier of "needs activation".
- Reduced motion: no pivot animation; gauges settle instantly.
- At 360 px the two sub-cards stack in one column and the threshold steppers keep 44 px targets; the card already wraps (`equipment-desk.tsx:2180`, `:2240`).
- Axe: the trigger slider needs a labelled unit and current-moisture description; the Activate button's disabled reason must be announced.

## Player mental model and learnability

- **Prerequisites:** fields need water, a pivot waters a field, and soil can be wet or dry.
- **Likely misconception:** the controller does one thing. It has two effects - tuning and the timer - and no message may merge them into "irrigation improved".
- **First success:** set 40% and 6 mm, watch a work order appear at 38% moisture, then activate it.
- **Teaching order:** the two effects -> threshold and amount -> the work order and its "waiting to activate" state -> water availability -> power and service.
- **Safe practice:** it appears once the player owns an irrigated field and a pivot, so manual watering exists first.

## Usability risks

- **Assuming water is applied automatically** - prevention: the work order reads "Waiting to activate" with the Activate button; recovery: the card explains activation applies the water.
- **Tuning without a pivot** - prevention: the tuning sub-card's no-pivot warning; recovery: "Assign pivot" links to machinery.
- **A threshold that never triggers or always triggers** - prevention: the live sentence and the current moisture; recovery: the moisture strip shows the field before the next window.
- **Ignoring water rights** - prevention: the run preview shows volume and availability; recovery: "See water rights" when unavailable.
- **A work order read as already watered** - prevention: the status chip and the sole Activate path; recovery: the card explains that activation applies the run.
- **A missing moisture reading read as 0%** - prevention: "not available" and the timer holding; recovery: the field strip links to the scout reading.
- **A rule dialog that traps the player** - prevention: Escape with a discard guard and focus return (`action-dialog.tsx:217-230`); recovery: the form keeps its last values.

## Emotional experience and pacing

- **Before:** hope for set-and-forget.
- **During:** trust builds as the timer books runs and uniformity ticks up.
- **After:** satisfaction when moisture holds without hand-watering.
- **Peak and ending:** the first automatic work order is the peak; the season moisture summary is the ending. Remove complacency - the activation step must stay visible.

## Juice and feedback moments

- **Work order created** (level 1): the plan chip appears with amount and moisture; reduced motion: instant chip; sound: none.
- **Uniformity tick** (level 1): the pivot score nudges up one point per night; reduced motion: numeric update; sound: none.
- **Activation** (level 2): the field moisture strip rises after the run; reduced motion: instant strip; sound: opt-in sprinkler patter.

## Open questions

- Will students activate a work order every time, or does the timer need an auto-activate mode they can see and toggle?
- Is uniformity understandable as a concept, or does it need a visual?
- Do two sub-cards confuse more than one card with two rows?

## Acceptance criteria

- [ ] A student can buy, bind, set a threshold and activate a run without reading JSON or a tool name.
- [ ] Purchase, threshold change and activation show a preview and a confirmation.
- [ ] The work order and uniformity change appear in the journal and are inspectable.
- [ ] Pivot tuning and the timer are shown as separate effects.
- [ ] A missing pivot is surfaced instead of silently doing nothing.
- [ ] The threshold and amount defaults are visible and editable.
- [ ] Water unavailability blocks the run with a reason and an enabling action.
- [ ] Power loss and worn condition stop the controller with a next action.
- [ ] The 40-acre minimum and cap are visible before the buy attempt.
- [ ] Resale updates cash and NAV once.
- [ ] The timer's threshold and amount are bounded, unit-labelled and defaulted (40%, 6 mm), with the current field moisture beside them.
- [ ] The work order reads in player words, never the raw `needs_activation` code.
- [ ] The run preview states millimetres, field, water volume and availability before activation, and the receipt reports what was applied.
- [ ] Pivot tuning and the timer each have their own line, so no message claims a merged "irrigation improved".
- [ ] At 360 px the sub-cards and dialogs do not overflow horizontally, and axe is clean with the timer dialog open.

## Core dependencies (out of scope)

- Uniformity gain, condition decay, power gating and the timer's exact behaviour are engine rules.
- Water rights, well capacity and pivot state come from the water and machinery systems.
- Soil moisture and weather come from the environmental systems.
- Auto-activation policy is a run-config decision the UI can only display.
