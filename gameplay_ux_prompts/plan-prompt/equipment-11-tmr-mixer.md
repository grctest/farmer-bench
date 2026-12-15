# TMR mixer wagon - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-11-tmr-mixer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are the one person on the farm who knows what the cows actually want for breakfast. You load the wagon with hay, silage, grain and minerals in the right order, watch the ration come together, and see the milk and herd health answer the next day. When a component runs out, you improvise before the herd notices.

## Goals

- Make a complete ration a satisfying recipe: four components, visible proportions, a clear mix order, and an obvious "this is balanced" state.
- Teach that omissions cost real milk and health, and that a partial ration is not a cheap ration.
- Make feed inventory, wagon fuel and batch capacity visible before the player commits.
- Make the dairy response legible: milk, components, SCC and health move because of the ration, not because of a label.
- Make the wagon's condition, service, breakdown and winter lay-up part of the same feeding ritual.
- Every mix traceable in records with its cost and outcome.

## Where it appears

- **Guided Farm:** a morning "Feed the herd" card with the current ration, a balance meter, and a one-tap "Mix recommended ration" action; a Ration Builder dialog; a "Feed short" recovery card; a milk-response card the next day.
- **Manual:** the mixer in the machinery roster; a `construct` / mix work-order form with component rows; feed-inventory panel; wagon status; calibration; repair and lay-up forms.
- **AI cockpit:** a feeding job view showing the ration the model chose, component amounts, mix order, yard conditions, expected versus actual milk response, and every rejection with its reason.

## Core loop

1. **Notice** - the "Feed the herd" card shows herd size, days of feed on hand, and a ration balance meter with the missing component highlighted.
2. **Choose** - open the Ration Builder: add or adjust hay, silage, cattle-grain and mineral-mix; pick the mix order; set kg per cow or a batch total.
3. **Confirm** - the preview shows batch weight, components consumed, diesel, mixing hours, cost per cow, and expected milk/health delta.
4. **See** - the wagon mixes, the bunk fills, and the next day's milk card shows the actual response against the forecast.
5. **Continue** - restock a short component, service the wagon, or adjust the ration when the herd's stage changes.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy / lease mixer | Shop > Machinery | New, used or lease; delivery date | Cash or lease obligation posts once; 7-day lead tracked |
| Build ration | Guided Farm > Feed card | Four components, kg, mix order | Ration draft with balance meter |
| Mix and feed | Ration Builder > Mix | Batch size, confirm | Work order runs; feed debited; diesel and hours charged; milk response scheduled |
| Save ration | Ration Builder | Name | Reusable ration preset per herd stage |
| Restock feed | Feed panel > Buy | Component, tons | Feed inventory increases; cost posts |
| Calibrate mixer | Wagon detail > Maintenance | Calibration kind | Debit factor resets; cost posts |
| Service / repair | Wagon card | Standard, express, yard | Quote, downtime, condition restored |
| Lay up / activate | Wagon card > Winter | Confirm | Lay-up fee posts; wagon unavailable until reactivated |
| Sell / auction | Holdings > Mixer | Private or auction | Proceeds or receivable; NAV updates once |

- Control specificity: each component is a kg stepper bounded by feed inventory and batch capacity and defaulted to the balanced recipe amount; rows are named feeds, never feed ids, and the mix order is a list with move-up/move-down buttons as well as drag.

## Screens and panels

- **Ration Builder:** four component rows with inventory chips ("hay 42 t", "mineral-mix 3 days"), kg steppers, a stacked proportion bar, a mix-order drag list, and a balance verdict ("Complete - balanced" / "Missing mineral-mix - milk and health will drop").
- **Feed card:** herd count, days of feed, today's ration, last mix outcome, and a milk-response sparkline.
- **Wagon detail:** condition ring, engine hours, service due, current calibration, fuel level, yard/pad condition badge.
- **Mix preview drawer:** batch weight, per-cow cost, expected milk and health delta, diesel and hours, storage capacity used.
- **Shop compare card:** new / used / lease columns with lead time and the used-condition caveat ("arrives at 58 condition, 2,000 h").
- **Records:** mix log with ration composition, cost and the following day's milk delta.

## Feedback and consequences

- **Before commitment:** the balance meter, the missing-component warning, expected milk/health delta, cost per cow, diesel and hours, and a mud/frozen-pad warning if conditions will force a penalty.
- **After commitment:** feed inventory drops, the wagon's hours and condition update, the ledger posts, and the milk response appears next day with a compare-to-forecast line.
- **Omissions are visible:** "No mineral-mix - expect lower milk and more health flags", not a silent yield haircut.
- **Wet bales / frozen silage / caked feed:** a condition warning with a "mix anyway" choice that records the penalty in the log.
- **Short component:** the order queues with "Buy 2 t of mineral-mix" as the next action; it never produces a partial ration silently or burns fuel for nothing.
- **Deal before commitment:** the Mix preview shows batch weight, per-cow cost and batch total side by side, diesel, mixing hours and expected milk/health delta - with the delta labelled a forecast until the next-day card compares it.
- **Receipt in the dialog:** a mix ends on a stage with the ration composition, cost, hours and the scheduled milk-response follow-up, plus a "Mix another batch" action; the records log holds the same receipt.

## Progression and unlocks

- Unlocks with the first dairy herd; the first ration is a guided four-ingredient recipe with the mix order fixed.
- Later players get mix-order freedom, batch sizing, saved rations per herd stage, calibration, yard-condition decisions and the contractor nutritionist advice card.
- Knowledge cards: "What makes a TMR complete", "The cost of a missing mineral", "Why frozen silage mixes badly".

## Failure and recovery

- **Missing component:** plain copy with a restock shortcut; the herd keeps its current feed state until the player acts.
- **Empty feed buffer:** the order queues; no fuel is consumed.
- **Empty diesel:** a refuel step is offered before the mix starts.
- **Muddy or frozen pad:** a warning with the expected penalty and a "wait for better conditions" option.
- **Grounded or broken wagon:** out-of-service card with ETA, repair CTA and a note that the herd can be fed by an alternative if one exists.
- **Cold-start failure:** a "retry with winter diesel" or "wait" choice, not a dead end.
- **Rejected repair or failed auction:** the asset and cash are unchanged; the next valid action is shown.
- **Retry:** no double charge, no double feed, no duplicate milk response.

## Workers and automation

- A feeding duty can be assigned to a crew member with a skill requirement; the crew panel shows the assignment, next due time and last result.
- The player can create a standing feeding plan ("morning + evening, stage-based ration") that the crew executes; every execution appears in the log with its ration and cost.
- An auto-feeder, if owned, is shown as a separate automation with its own policy and a handoff indicator ("wagon mix -> auto-feeder distribution").
- AI cockpit: each automatic mix is a step with inputs, preview, result and the milk follow-up, so a model's feeding decisions can be reviewed day by day.

## Accessibility and comfort

- Keyboard: the Feed card opens with Enter; the component steppers take arrow keys; the mix-order list supports move-up/move-down; the Mix button is the only primary action.
- The balance meter uses text and icons, not color alone ("3 of 4 components").
- Reduced motion disables wagon animation and number tweening.
- Quantities always show units (kg, t, L, h) and per-cow cost is labeled as such.
- Long ration names wrap rather than truncate; the mix log is a real table with headers.
- Keyboard: steppers take arrows and typed entry, the mix-order list has move-up/down buttons as well as drag, Tab runs components, order, preview, Mix; Escape closes the builder with a discard guard when the draft is dirty and returns focus to the Feed card.
- At 360 px the four component rows and the proportion bar stack without horizontal overflow; 44 px targets on steppers and Mix; axe clean for serious/critical violations with the builder open; the balance meter's accessible name reads the same "3 of 4 components" text as the visible verdict.

## Player mental model and learnability

- **Prerequisites:** the student knows a dairy herd eats a daily ration, that feed sits in inventory, and that milk responds to what the cows eat.
- **Likely misconception:** a partial ration is a cheap ration. Missing mineral-mix lowers milk and raises health flags, so the balance meter must name the missing component and its effect before Mix.
- **First success:** build the fixed four-ingredient guided ration, mix it, and see the next-day milk card compare actual to forecast.
- **Teaching order:** the Feed card, the four components, the balance verdict, mix order, cost per cow, then yard conditions and saved rations.
- **Safe practice:** a short component queues the job with a restock next step and never burns diesel on a silent partial ration; a rejected repair leaves cash and the wagon unchanged.

## Usability risks

- **Mixing with a missing component** - prevention: the balance verdict reads "Missing mineral-mix - milk and health will drop" with the Mix button consequence; recovery: restock shortcut, and the herd keeps its current feed state until the player acts.
- **Forcing a mix on a muddy or frozen pad** - prevention: a condition warning with the expected penalty and a wait option; recovery: the penalty is recorded in the log and shown afterwards if mixed anyway.
- **Trusting per-cow cost as the batch total** - prevention: per-cow cost is labeled and the batch weight and total sit beside it; recovery: the records log reconciles cost per mix.
- **Laying the wagon up and forgetting to reactivate** - prevention: the wagon shows unavailable until reactivated; recovery: the Feed card flags the herd unfed and links to activation.
- **A feed with no inventory reading shown as plenty** - prevention: each component chip states tons on hand or "stock unknown", never a blank that reads as full; recovery: the restock action is beside the chip.
- **A mix button enabled while the ration is incomplete** - prevention: Mix stays disabled with the missing-component verdict as its reason, not a silent grey; recovery: the restock shortcut or an explicit "mix anyway" that records the penalty.

## Emotional experience and pacing

- **Before:** custodial pride - the herd depends on this morning's ration.
- **During:** recipe-like focus as proportions balance.
- **After:** satisfaction when milk follows the forecast; honest concern when health flags appear.
- **Peak and ending:** the balance verdict turning "Complete - balanced" is the peak; the next-day milk response is the ending. Remove the anxiety of an unexplained milk dip.

## Juice and feedback moments

- **Balance verdict settles** (level 1): the stacked proportion bar closes to 100% and the verdict text changes; reduced motion: instant verdict; sound: none.
- **Mix runs** (level 2): the wagon drum turns and the bunk fills; reduced motion: static fill with final numbers; sound: mixer hum, opt-in.
- **Milk response card** (level 2): actual versus forecast draws together on the sparkline; reduced motion: final numbers with a delta chip; sound: none.
- **Short component** (level 1): the missing row is outlined with the restock action; reduced motion: same; sound: none.

## Open questions

- Is per-cow cost or total batch cost the number a student understands better for choosing a ration?
- How many days does a milk-response signal need before it is attributable to the ration rather than noise?
- Should mix order be taught as fixed first, or is it better shown as a free choice with a warning from day one?

## Acceptance criteria

- [ ] A student can build and feed a complete ration without reading JSON or a tool name.
- [ ] The balance meter names the missing component and its expected effect before mixing.
- [ ] The mix preview shows feed, diesel, hours, cost and expected milk/health delta.
- [ ] The next-day milk card compares actual to forecast and links to the mix that caused it.
- [ ] A short component queues the job with a restock next step; it never yields a silent partial ration.
- [ ] A forced mix in mud/frozen conditions records the penalty and shows it afterwards.
- [ ] Feed, cash, hours and condition each change exactly once per mix.
- [ ] The wagon's service, repair, lay-up and resale states are reachable from the same asset page.
- [ ] No raw tool name, JSON or feed id appears in the builder; components are named feeds.
- [ ] Each kg stepper is bounded by inventory and batch capacity, unit-labelled, and defaults to the balanced amount.
- [ ] Per-cow cost and batch total are shown together, and the milk/health delta is labelled a forecast before Mix.
- [ ] A component with unknown stock reads "stock unknown", never as full, and a test names that behaviour.
- [ ] Mix is disabled with the missing-component reason visible, and the mix ends in a receipt with a do-another action.
- [ ] At 360 px the builder has no horizontal overflow and axe is clean with it open.

## Core dependencies (out of scope)

- The exact milk-yield, SCC and herd-health response to a ration, feed digestibility, and the per-component nutrient math are engine-owned.
- Batch capacity and the mixer's tank default must come from the engine; do not show a capacity the simulation does not enforce.
- Whether a mixer-specific calibration debit is consumed by settlement is engine-dependent; if it is not live, show calibration as read-only status instead of a dead control.
- Diesel pricing, maintenance cost, repair downtime and auction economics are engine numbers; the UI displays the final amounts.
