# Custom tillage - gameplay UX prompt

> Adapted from `prompts/plan-prompt/contractors-07-custom-tillage.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Planting day is coming and your seedbed isn't ready. You call in a tillage crew instead of buying a tractor and implement, and you watch the field turn from stubble into a plantable bed - as long as the ground is fit to work and you're not fighting your own no-till plan.

## Goals

- Let the player hire a tillage crew to prepare a seedbed and see real residue and soil changes.
- Teach timing: working wet or frozen ground is worse than waiting; spring capacity is contested.
- Respect the farm's own plan: a no-till field must refuse a paid tillage hire rather than silently accept it.
- Make the hire comparable with owning equipment, and make the cost reconcile against a field that is genuinely fit to plant.
- Keep the relationship alive: standing changes crew access, not the price.

## Where it appears

- **Guided Farm:** Field card "Seedbed not ready" with a residue and moisture badge; Contractor Board "Custom tillage"; tillage work-order card in the plan queue; post-till "Seedbed ready" report; field plan chip (no-till / conventional).
- **Manual:** Machinery -> Hire contractor (service: tillage); machinery-status quotes; shared-market capacity; till_field action; field residue and trafficability panel.
- **AI cockpit:** the trace shows the agent reading the quote and weather, checking the field plan, booking, then verifying that a real till operation changed the field. A decision line flags "refused: no-till plan" when applicable.

## Core loop

1. **Notice** - a field card shows heavy residue, a planting countdown and "Seedbed: not ready".
2. **Check** - open the field panel: residue cover, moisture, trafficability, no-till status and the planting window.
3. **Choose** - open the tillage crew board; compare the quote with an owned tractor or renting, and decide whether to till or switch the field plan.
4. **Confirm** - book the crew for a trafficable week. Preview shows rate, total, crew-days, expected residue change, planting-readiness gain and the cancellation penalty.
5. **Afterwards** - the crew completes a real till operation, the residue and seedbed values change, and the plan-queue card becomes "Plant next". Next: plant, or rebook if the field stayed too wet.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect field | Field card | Field | Residue, moisture, trafficability, no-till, planting window |
| Open tillage crew | Contractor Board | - | Quotes and capacity |
| Compare weeks | Quote strip | Week | Rate, booked share, crew-days, weather |
| Book crew | "Book this week" | Field, acres, week, offer | Reserves crew-days; locks cost |
| Change field plan | Field panel | Plan | Toggles no-till/conventional with a warning |
| Confirm | Review step | - | Contract queued for a real till operation |
| Cancel | Contract card | Confirmation | 25% penalty, -3 standing, crew-days released |
| View till report | Completion card | Field | Residue before/after, seedbed score, next action |
| Pick field and week | Booking wizard | Field: picker by name, acres, residue and plan chip - never a field id; week: 9-week strip defaulted to the first trafficable week with crew-days; acres: integer, 1 to the field's size, prefilled | No-till, too-wet and frozen refusals render inline under the field picker with the way forward, before any cost exists |

## Screens and panels

- **Tillage board card:** "Custom tillage", promise "Prepares a seedbed on your field", price range ("$25-$62.50/acre by demand"), next available week, capacity pill.
- **Booking wizard:** Field -> Week -> Review. If the field is no-till, the wizard stops at field selection with "This field is under a no-till plan" and offers "Change plan" or "Pick another field".
- **Field readiness panel:** residue gauge, moisture, trafficability badge (Good / Marginal / Too wet / Frozen), no-till chip and a planting-window bar.
- **Till report:** residue before/after, compaction risk note, seedbed score, and "Next: plant within X days".
- **Comparison card:** hired crew vs owned tractor + operator vs rent, with cost and timing lines.

## Feedback and consequences

- **Before commitment:** quote, total, crew-days, week, weather risk, expected residue/seedbed change, and a wet-ground warning.
- **No-till refusal is shown before money is spent** - never a paid booking followed by a shrug.
- **After completion:** the field visibly changes, the expense posts, and the journal explains the planting benefit.
- **If the field was worked too wet:** the report names compaction risk and the yield caution instead of hiding it.
- Hedging: the quote strip shows expensive spring weeks; raising the offer does not add crew-days.
- **In-dialog receipt:** booking ends in the dialog (field, week, acres, crew-days, rate, total, penalty) with a "Change plan" shortcut when the field is no-till; the till report is the second receipt (residue before/after, seedbed score, next plant date). Both stay until dismissed.
- The Review step keeps the deal beside Confirm as one block (acres x rate = total, cash after, 25% penalty) and restates the field's plan, so no refusal can surface only after payment.

## Progression and unlocks

- Unlocks when the first field needs tillage or after the "Seeding" tutorial.
- First task: prepare one field and plant it.
- Later layers: no-till conservation trade-offs, spring capacity crunch, and comparing owned versus hired tillage across several fields.
- Complexity grows with field count and weather, not with hidden settings.

## Failure and recovery

- **No-till refusal:** "This field is under a no-till plan. Change the plan or choose another field." Keep the booking form intact.
- **Too wet or frozen:** "This field is too wet to work. Wait for a dry window or pick another field." Show the next trafficable week.
- **Peak week full:** next available week with a jump.
- **Wrong phase / external labour off:** specific copy and the next action.
- **Cancellation:** penalty and standing preview, then a receipt.
- Failed attempts leave the contract in a readable state with a specific status and a retry path.

## Workers and automation

- Hired crew-days substitute for an owned tractor and operator without double-counting labour.
- The plan queue can batch "book tillage -> plant" with one dry-run preview.
- Suggestions: "Field 2 is dry and planting opens in 5 days - book a tillage crew?"
- In AI mode the agent may book, switch the field plan or decline; the cockpit shows the field plan and weather behind the choice.

## Accessibility and comfort

- Trafficability uses words plus a meter; residue uses a percentage and a texture legend.
- The week strip is keyboard-navigable and summarised in text.
- Confirmation announces total and penalty; the no-till refusal is announced immediately, not only coloured.
- Money in dollars per acre; acres as integers.
- Reduced motion removes soil-turning animation; the before/after numbers remain.
- Progress and status do not rely on green/red alone.
- At 360 px the readiness panel and quote strip stack with no horizontal overflow, and the residue gauge and trafficability badge keep their text labels at that width.
- Axe is clean for serious/critical; the no-till refusal is an alert whose text matches the visible message, and every control's name matches its visible label.

## Player mental model and learnability

- **Prerequisites:** the student has a field with heavy residue and knows planting needs a seedbed.
- **Likely misconception:** "hiring tillage is always an improvement." Working wet or frozen ground compacts it, and a no-till field refuses the hire outright.
- **First success:** book one trafficable week, see the till report change residue and seedbed score, then plant within the window.
- **Teaching order:** read field readiness, weigh till versus changing the plan, book a trafficable week, then plant.
- **Safe practice:** the field readiness panel and the comparison card are read-only, so a student can see trafficability and cost before booking.

## Usability risks

- **Paying for tillage on a no-till field** - prevention: the wizard stops at field selection with "This field is under a no-till plan" and offers "Change plan" or "Pick another field"; recovery: the booking form stays intact with no charge.
- **Working ground that is too wet** - prevention: the trafficability badge shows Too wet or Frozen before booking; recovery: the refusal shows the next trafficable week and keeps the field selected.
- **Treating the expense as a guaranteed yield gain** - prevention: the till report shows residue before/after and a compaction caution; recovery: the journal explains the planting benefit honestly.
- **Expecting a paid booking to have already changed the field** - prevention: the contract sits in the plan queue until the work order completes; recovery: the completion card reports the real change.
- **A greyed "Book this week" with no reason** - prevention: the week row states why ("0 crew-days left" or "too wet to work"), never a silent disable; recovery: the scan jumps to the next trafficable week.
- **A compaction caution dressed as a settled yield loss** - prevention: the caution is labelled an estimate with no invented number; recovery: the journal reports the actual residue and seedbed change.

## Emotional experience and pacing

- **Before:** deadline pressure - planting day is coming and the seedbed is not ready.
- **During:** judgment while comparing the crew, an owned tractor and the field plan.
- **After:** readiness when the residue drops and "Plant next" appears; caution if the field was worked too wet.
- **Peak and ending:** the till report showing a plantable seedbed is the peak; the first planting after it is the ending. Remove the feeling of blind spending.

## Juice and feedback moments

- **Trafficability badge** (level 1): Good / Marginal / Too wet / Frozen with words and a meter; reduced motion: same; sound: none.
- **No-till refusal** (level 1): the wizard announces the refusal at field selection with both ways forward; reduced motion: same; sound: none.
- **Till complete** (level 3): the field texture changes from stubble to bed and the residue gauge falls; reduced motion: before/after numbers; sound: soil crunch, opt-in.
- **Contract card queued** (level 2): the plan queue card flips to "Plant next" after completion; reduced motion: instant flip; sound: none.

## Open questions

- Do students understand the compaction caution, or does it need a visible yield-risk number?
- Should the no-till refusal offer one-click plan change inside the wizard?
- Is the comparison card (crew vs owned vs rent) consulted before booking, or should it be part of the review step?

## Acceptance criteria

- [ ] A student can go from an unready field to a tilled, plantable field without reading a tool name.
- [ ] A no-till field refuses the hire before any cost is posted, with a path to change the plan.
- [ ] The quote strip, crew-days and total are visible before confirming.
- [ ] The till operation changes residue/seedbed state and the change is reported in the journal.
- [ ] Wet or frozen ground is blocked with a clear next step.
- [ ] Cancelling previews penalty and standing, then leaves no charge or field effect.
- [ ] The expense appears once and reconciles with cash.
- [ ] The Review step shows the deal before Confirm and booking ends in an in-dialog receipt; the till report is a second receipt.
- [ ] The field is chosen by a name-and-state picker, acres are bounded and prefilled, and the week defaults to the first trafficable week with crew-days.
- [ ] Every unavailable week or field says why in visible text, and the next valid option is one action away.
- [ ] At 360 px there is no horizontal overflow, targets meet 44 px, and the wizard is keyboard-complete with Escape and focus return.
- [ ] Axe is clean for serious/critical and a test names the refusal-before-charge and the residue before/after report.

## Core dependencies (out of scope)

- Residue decomposition, compaction, erosion and the real effect of tillage on yield are engine-owned. This prompt asks only that the player sees an honest seedbed report.
- Conservation-plan rules beyond "no-till refuses" would need core policy design.
- Owned-machine depreciation and repair are separate systems; the comparison card must use their published numbers rather than invent them.
