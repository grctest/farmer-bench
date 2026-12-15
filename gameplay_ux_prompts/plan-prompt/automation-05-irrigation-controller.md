# Irrigation controller - gameplay UX prompt

> Adapted from `prompts/plan-prompt/automation-05-irrigation-controller.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Press one button and the fields water themselves at the right moment - a timer that watches the soil and books the run, plus a tuner that keeps the pivot even. It is the automation that should feel most "set and forget", which is why it must be honest when it is not.

## Goals

- Make two separate effects unmistakable: **pivot tuning** (uniformity improves each night the controller runs) and **the irrigation timer** (a threshold and amount that create an irrigation work order).
- Teach thresholds: trigger at a soil-moisture percentage (default 40%) and apply an amount in mm (default 6 mm).
- Show the work order the timer creates and its status (`needs_activation`, activated, completed).
- Respect water: a run competes with water rights, well capacity and the pivot.
- Upkeep: 2 kW, condition wear, 90,000¢ service.

## Where it appears

- **Guided Farm:** an Irrigation card in Holdings, a Field moisture strip on the farm map, an Automation panel with two sub-cards, and a work-order chip in the plan queue.
- **Manual:** operations tools (buy/bind/service/sell/status/power) plus the irrigation work-order tools; the pivot and water tools remain separate.
- **AI cockpit:** the model's threshold choice, the work order it created and the pivot uniformity change.

## Core loop

1. **Notice** the Irrigation card: pivot uniformity, soil moisture, timer armed?, controller condition and power.
2. **Choose** - buy, bind `irrigation_timer`, set threshold and amount, service, or activate the work order.
3. **Confirm** with a preview of the water volume and cost the run implies.
4. **See** the work order appear ("Irrigate 6 mm at 38% moisture - needs activation") and the uniformity score tick up.
5. **Activate** the run when the water is available; the field moisture updates.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy irrigation controller | Machinery > Automation | Confirm | Posts capital and cash once; needs 40+ irrigated acres |
| Bind `irrigation_timer` | Automation card > Rule | Field/pivot | Enables the timer work order |
| Set threshold / amount | Timer sub-card | Trigger % (default 40), mm (default 6) | Controls when and how much the timer requests |
| Activate irrigation run | Work-order card | Confirm | Applies water to the field |
| Service | Automation card | Confirm | Restores condition for the service fee |
| Sell asset | Automation card > More | Confirm | Resale to cash, removed from NAV |

- Threshold and amount are bounded number controls, not text: trigger 0-100% (default 40, step 1) and amount 0-50 mm (default 6, step 1), each with a unit chip and a live sentence ("water when the field falls below 40%; apply 6 mm"); the field/pivot binding is a picker, and the work-order status is shown in words ("Waiting to activate"), never the raw `needs_activation` code.

## Screens and panels

- **Controller card:** condition bar with 10% marker, 2 kW chip, rule chip, last run.
- **Pivot tuning sub-card:** "Uniformity +2 per night" with the current uniformity score and a "no pivot" warning when none is assigned - the tuning cannot run without a pivot.
- **Timer sub-card:** threshold and amount inputs with plain hints ("water when the field falls below 40%"), an armed chip, and the work order it last created.
- **Work-order card:** amount, field, status chip (`needs_activation`), activate button, water availability note.
- **Power card:** 2 kW draw.
- **Empty state:** "No irrigation controller. Without one you water by hand; a controller costs X¢ and needs 40+ irrigated acres."

## Feedback and consequences

- **Before commitment:** capital, upkeep, power, acre check, and the two effects explained separately.
- **After commitment:** nightly uniformity line, timer work-order card, moisture update after activation.
- **Warnings:** no pivot (tuning cannot run), no water available, rule unbound, no power, worn out.
- **Honesty:** the UI never merges the two effects into one vague "irrigation improved" message.
- **In-dialog receipt:** Buy, Service and Activate end with a receipt - the cash settled once, the condition restored, or for a run the millimetres applied, the water drawn and the field's new moisture - and the work-order card keeps that receipt until dismissed.
- **Deal visible before commitment:** the run preview reads "6 mm on F-003 - about N water units - needs activation", the buy preview reads "capital X¢ + 2 kW of Y kW supply", and the timer preview shows the threshold against the current moisture, so the trigger is visible before it fires.

## Progression and unlocks

- Appears once the player has an irrigated field and a working pivot.
- Tutorial beat: "let the timer book your next watering".
- Multiple pivots and AI cockpit irrigation history unlock with scale.

## Failure and recovery

- "There is no pivot for the controller to tune." -> "Assign pivot".
- "No water is available for this run." -> "See water rights".
- "No rule is bound; no work order was created." -> "Bind rule".
- "No power - the controller did not run." -> "Check power".
- "The controller is worn out." -> "Service".

## Workers and automation

- Crew panel shows 0.5 h/day saved and 0.25 h/day still required.
- The work order binds worker and machine capacity; the plan queue shows it alongside other chores.
- AI mode: the cockpit shows the threshold the model chose and whether it activated the run.

## Accessibility and comfort

- Keyboard path to card and dialogs; inputs have units and hints.
- Percent and mm use tabular figures.
- Moisture and uniformity charts have text summaries.
- Reduced motion disables the pivot animation.
- Escape closes the timer, service and activation dialogs with a discard guard, and focus returns to the card that opened them.
- At 360 px the two sub-cards stack with the threshold, amount and work-order chip in one column and no horizontal overflow; the slider, steppers and Activate button keep 44 px targets, and axe is clean with the timer dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows fields need water, a pivot waters a field and soil can be wet or dry.
- **Likely misconception:** the controller does one thing. It has two effects - pivot tuning and the irrigation timer - and the UI must never merge them into one vague "irrigation improved" message.
- **First success:** set the 40% threshold and 6 mm amount, watch a work order appear at 38% moisture, then activate it.
- **Teaching order:** the two effects, threshold and amount, the work order and its `needs_activation` state, water availability, then power and service.
- **Safe practice:** it appears once the player owns an irrigated field and a pivot, so the manual watering habit exists first.

## Usability risks

- **Assuming water will be applied automatically** - prevention: the work order shows `needs_activation` and the activate button; recovery: the card explains that activation applies the water.
- **Tuning without a pivot** - prevention: the pivot sub-card shows a "no pivot" warning; recovery: "Assign pivot" links to machinery.
- **Setting a threshold that never triggers or always triggers** - prevention: plain hints under the inputs ("water when the field falls below 40%"); recovery: the moisture strip shows the effect before the next window.
- **Ignoring water rights** - prevention: the run preview shows the water volume and the availability note; recovery: "See water rights" when unavailable.
- **An out-of-range threshold that never triggers** - prevention: the trigger is clamped to 0-100% with the current moisture shown beside it; recovery: the moisture strip shows the field before the next window.
- **A work order read as already watered** - prevention: the chip says "Waiting to activate" and the Activate button is the only way water moves; recovery: the card explains that activation applies the run.
- **A missing moisture reading read as 0%** - prevention: an unpublished moisture says "not available" and the timer holds rather than firing; recovery: the field strip links to the scout reading.

## Emotional experience and pacing

- **Before:** hope for set-and-forget.
- **During:** trust building as the timer books runs and uniformity ticks up.
- **After:** satisfaction when the field moisture holds without hand-watering.
- **Peak and ending:** the first automatic work order is the peak; the season moisture summary is the ending. Remove complacency - the "needs activation" step must stay visible.

## Juice and feedback moments

- **Work order created** (level 1): the plan-queue chip appears with amount and moisture; reduced motion: instant chip; sound: none.
- **Uniformity tick** (level 1): the pivot score nudges up one point per night; reduced motion: numeric update; sound: none.
- **Activation** (level 2): the field moisture strip rises after the run; reduced motion: instant strip; sound: opt-in sprinkler patter.

## Open questions

- Will students activate a work order every time, or does the timer need an auto-activate mode?
- Is uniformity understandable as a concept, or does it need a visual?
- Do two sub-cards confuse more than one card with two rows?

## Acceptance criteria

- [ ] A student can buy, bind, set a threshold and activate a run without reading JSON or a tool name.
- [ ] Purchase, threshold change and run activation show a preview and confirmation.
- [ ] The timer work order and uniformity change appear in the journal/inbox.
- [ ] Pivot tuning and the timer work order are shown as separate effects.
- [ ] A missing pivot is surfaced instead of silently doing nothing.
- [ ] The threshold and amount defaults are visible and editable.
- [ ] Water unavailability blocks the run with a reason and an enabling action.
- [ ] Power loss and worn condition stop the controller with a next action.
- [ ] The 40-acre minimum and cap are enforced clearly.
- [ ] Resale updates cash and NAV once.
- [ ] The timer's threshold and amount are bounded, unit-labelled and defaulted (40%, 6 mm), and the current field moisture sits beside them.
- [ ] The work order reads in player words ("Waiting to activate"), never the raw `needs_activation` status code.
- [ ] The run preview states millimetres, field, water volume and availability before activation, and the receipt reports what was applied.
- [ ] Pivot tuning and the timer each have their own line, so no message claims a merged "irrigation improved".
- [ ] At 360 px the sub-cards and dialogs do not overflow horizontally, and axe is clean with the timer dialog open.

## Core dependencies (out of scope)

- Uniformity gain, condition decay, power gating and the timer's exact behavior are engine rules.
- Water rights, well capacity and pivot state come from the water and machinery systems.
- Soil moisture and weather come from the environmental systems.
