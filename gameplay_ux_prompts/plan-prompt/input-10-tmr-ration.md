# TMR ration - gameplay UX prompt

> Adapted from `prompts/plan-prompt/input-10-tmr-ration.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The herd is already lowing when you climb into the loader. You mix the ration yourself, watching the wagon fill with the right components, and by evening the milk tank tells you whether you got it right. Feeding a herd is a recipe you can learn.

## Goals

- Let the player buy or mix a ration whose components are visible, not a mystery bag.
- Show ration completeness against the species' needs, naming any missing component specifically.
- Show expected gain and milk response before feeding, and compare it with what actually happened after.
- Make ration switches costly for the published transition days, and prevent relabelling from dodging the penalty.
- Keep the feed lot, consumption and cost honest across the tick and the year boundary.

## Where it appears

- **Guided Farm:** `Feed` card on the herd group; a `Ration incomplete` chip; a `Mix TMR` action in the feed barn; a milk or gain response card after feeding.
- **Manual:** `More tools` -> `Livestock` -> `Buy feed` / `Mix ration` / `Feed herd`; the ration builder with component rows; feed inventory.
- **AI cockpit:** a nutrition trace with the components, completeness, expected and actual performance.

## Core loop

1. **Notice** - the dairy group card says `Ration incomplete: mineral missing` or the milk line dips.
2. **Open the ration** - the builder lists the components, what is on hand, and a completeness ring at 80%.
3. **Fix it** - add the missing mineral; the ring fills and the expected milk line rises.
4. **Preview** - `Expected: +1.2 L/head/day, cost $3.40/head/day`, with the switch penalty if the ration changed recently.
5. **Feed** - confirm; the wagon work order runs and the feed lot is consumed.
6. **Check tonight** - the response card compares expected with actual milk or gain and explains the gap.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy TMR | Shop > Feed | Quantity | Posts one expense and creates a feed lot |
| Mix ration | Feed barn | Components, quantities | Creates a mixed ration lot |
| Add component | Ration builder | Component, amount | Updates completeness and cost |
| Feed herd | Herd group card | Ration, group | Queues the feeding and consumes the lot |
| Switch ration | Ration builder | New ration | Warns about the transition penalty before confirming |
| View response | Response card | - | Expected vs actual gain or milk |
| View components | Ration card | - | Component list, sources and on-hand amounts |

- Component amounts are bounded steppers with unit chips (kg, lb) and a default share from the species' requirement; the component is a picker showing on-hand and source, the ration is chosen by name with its completeness, and the feed lot shows quantity, age and cost rather than a lot id.

## Screens and panels

- **Ration card:** component rows (component, share, amount, source), a completeness ring with a percentage, missing items in red text, and the expected performance line.
- **Switch-penalty banner:** `Changing ration - production dips for 7 days` with the dates and the option to postpone.
- **Feed lot inventory:** lot id, quantity, age, cost and `Feed`.
- **Response card:** expected vs actual milk or gain as a small chart plus a sentence (`Milk 2% below expected - protein component low`).
- **Herd group card:** head count, current ration, days on ration, milk or gain trend and the `Feed` action.
- **Empty state:** `No ration yet. Buy TMR or mix one.`

## Feedback and consequences

- **Before feeding:** completeness, cost per head per day, expected gain or milk, and any switch penalty with its dates.
- **On purchase:** one cash expense, one unique feed lot, a journal line.
- **On feeding:** the lot is consumed once; the herd card shows the ration and the day count.
- **After the night:** actual milk or gain is recorded and compared with the expectation; a gap names the suspected component.
- **Warnings:** `Ration incomplete - missing mineral`, `Switch penalty active for 4 more days`, `This lot is already reserved for another group`.
- **In-dialog receipt:** feeding ends on a receipt with the group, ration, head count, lot consumed, cost per head and total, and the days on ration, with `Feed another group` beside `Done`.
- **The deal before the commitment:** the preview shows completeness, cost per head per day, expected milk or gain, and any switch penalty with its dates together; expected performance is labelled an estimate until the response card compares it with the night's actual.

## Progression and unlocks

- Unlocks with the first herd.
- Tutorial 1: read a ration card. Tutorial 2: fix an incomplete ration. Tutorial 3: read the response card.
- Later layers: a saved ration per group, ingredient substitution with cost comparison, and a `Herd nutrition` badge.

## Failure and recovery

- `This ration is missing a component: mineral.` Names it and offers the component picker.
- `No feed storage space.` Offers feeding a lot or selling some.
- `No cash for this purchase.` Shows the gap.
- `The switch penalty is still active - switch on Day N to avoid it.` Offers to postpone.
- `This feed lot has already been consumed.` Shows the herd and the day it was fed.
- A rejected feed consumes no lot and posts no cost.

## Workers and automation

- Feeding runs as a work order with the mixer wagon and crew; the plan queue shows the machine, hours and fuel.
- A saved ration can be queued for the whole week, but each feeding still consumes a real lot.
- Automation can alert `Ration running low` and `Switch window open`; the player confirms.
- In AI mode the cockpit shows the model's component choices and the performance it expected.

## Accessibility and comfort

- Completeness is a percentage plus the missing-component names, not colour alone.
- Costs show per head per day and per group per day, with units.
- The response chart has a text equivalent and a delta in the herd's unit (L or kg).
- The component rows are a keyboard-navigable table.
- Reduced motion keeps the ring update instant.
- At 360 px the ration card, the component table (as stacked rows) and the response card stack in one column with no horizontal overflow, and the amount steppers keep 44 px targets.
- Axe is clean with the ration builder open (no serious/critical); the completeness ring is announced as `80 percent, missing mineral` and the response chart has a text equivalent in the herd's unit.

## Player mental model and learnability

- **Prerequisites:** the student knows a herd group eats feed and that milk or gain responds to the diet.
- **Likely misconception:** any feed fills the herd. The completeness ring and the missing-component names must show that a ration is a recipe with required parts.
- **First success:** add the missing mineral, watch the ring fill and the expected milk line rise before feeding.
- **Teaching order:** read a ration card, fix an incomplete ration, preview cost and response, feed, read the response card.
- **Safe practice:** mix and preview rations in the feed barn without feeding until the ration is complete.

## Usability risks

- **Feeding an incomplete ration** - prevention: missing components are named in red text before feeding; recovery: the error offers the component picker and keeps the ration.
- **Switching rations without noticing the dip** - prevention: the switch-penalty banner shows the seven days and dates before confirmation; recovery: `Postpone` is offered until the window passes.
- **Comparing expected with actual too casually** - prevention: the response card puts them together with a gap sentence; recovery: the gap names the suspected component so the next mix can change.
- **A missing component read as zero-cost** - prevention: a component with no on-hand stock shows `none in storage` with the buy price beside the row, not a silent zero amount; recovery: the row offers the shop or a substitute.
- **A feed lot already consumed being fed again** - prevention: consumed lots leave the picker and the herd card shows the last feeding; recovery: the refusal names the herd and the day it was fed.

## Emotional experience and pacing

- **Before:** the herd is lowing and the milk line dipped.
- **During:** hands-on mixing - a recipe coming together with a visible ring.
- **After:** the evening tank either vindicates the mix or teaches what the gap means.
- **Peak and ending:** the response card is the ending; the wagon running is the working peak.

## Juice and feedback moments

- **Completeness ring fills** (level 1): the missing item clears and the expected line updates; reduced motion: instant ring; sound: none.
- **Feeding runs** (level 2): the feed lot is consumed and the herd card shows the ration and day count; reduced motion: instant values; sound: none.
- **Switch penalty banner** (level 1): the dates and the postpone option are visible; reduced motion: same; sound: none.
- **Response card** (level 2): expected and actual draw together with a plain delta; reduced motion: final chart and sentence; sound: none.

## Open questions

- Should the response card blame a component, or only describe the gap until evidence is stronger?
- Is the switch penalty best shown in days, in litres, or in dollars?
- How much of a ration should a student be able to save and repeat before it feels like a spreadsheet?

## Acceptance criteria

- [ ] A student can explain what makes a ration complete and fix one that is not.
- [ ] Missing components are named before feeding, not discovered after.
- [ ] Expected and actual performance are shown together with a plain explanation of gaps.
- [ ] A ration switch shows the transition penalty and its dates before it is confirmed.
- [ ] Feed lots are consumed once and cost posts once.
- [ ] Rejections leave the ration and the lot intact.
- [ ] No raw tool name, JSON or lot id appears on the feed surface; rations, components and lots are chosen by name with quantity and cost.
- [ ] Component amounts are bounded, unit-labelled and defaulted from the species' requirement, and expected performance is labelled an estimate.
- [ ] The preview shows completeness, cost per head, expected response and switch-penalty dates together, and feeding ends in a receipt.
- [ ] A component with no stock shows `none in storage` plus its price, never a zero amount; a test names that behaviour.
- [ ] At 360 px the builder has no horizontal overflow and axe is clean with it open.

## Core dependencies (out of scope)

- The species ration requirements, component list, completeness evaluation, gain and milk response and the switch penalty are engine-owned.
- Feed storage capacity and lot identity are engine state.
- Whether an incomplete ration is refused or merely priced lower is an engine rule; the UI must show which happens and why.
