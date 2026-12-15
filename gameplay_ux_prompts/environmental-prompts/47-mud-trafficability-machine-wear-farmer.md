# Mud trafficability machine wear farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/47-mud-trafficability-machine-wear-farmer.md`. Focus: the Guided Farm decision at the headland - whether the soil will take the machine today, and what forcing it would cost in wear, fuel and breakdowns.

## Player fantasy

You are at the field gate with a loaded machine and a job that should have run yesterday. The soil has an answer: saturated, frozen, or fit. You want to read it honestly, understand the wear and fuel a muddy pass would cost, and feel good about the patience that saves a gearbox - or the gamble that did not.

## Goals

- **See the field's answer:** soil moisture, frozen state, trafficability and the specific reason when it is blocked.
- **Make the block real:** saturated or frozen ground actually stops fieldwork rather than warning about it.
- **Carry it into the window:** the work window reflects field fitness, not just weather.
- **Make scheduling honest:** the scheduler refuses or reschedules blocked work instead of pretending it ran.
- **Price the risk:** muddy or frozen work adds wear and fuel, and the preview shows both.
- **Feel the consequence:** pushing through causes breakdowns, delays and repair costs.
- **Learn patience:** the season summary compares waiting with forcing.

## Where it appears

- **Guided Farm:** the field card's trafficability block, the machine card's wear and fuel, the work-order queue and the field-fit dialog. The job preview is the centre of the experience.
- **Manual:** `get_field_status` and `get_machinery_status` forms with field and machine pickers.
- **AI cockpit:** the scheduler's decision, the blocked reason, and the wear and fuel deltas after a job.

## Core loop

1. **Notice** the trafficability block: moisture, frozen flag, reason and the last time it was checked.
2. **Choose** a field, a machine and a job - or choose to wait.
3. **Confirm** the job after a preview of estimated wear, fuel and the stuck risk.
4. **See** the receipt: wear added, fuel burned, time taken, or the block and its reason.
5. **Plan** the queue around the next fit window, with a repair decision if a machine went down.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read field fit | Field card | Field | Moisture, frozen state, trafficability and reason |
| Read machine health | Machine card | Machine | Wear, fuel, condition and last job |
| Preview a job | Queue > Preview | Field, machine, job | Estimated wear, fuel and stuck risk |
| Schedule or hold | Queue | Job | Order placed, or held with the fit reason |
| Repair a machine | Machine card > Repair | Machine | Quote, downtime and the orders it unblocks |
| Review the queue | Queue tab | - | Blocked and ready orders with reasons |

- Field and machine are pickers showing fit verdict and wear, never ids; a field that is saturated or frozen is listed with its reason instead of being silently absent.
- The job preview presents estimated wear (%), litres, stuck-risk band and next fit window in one bounded block, each tagged estimate, before Schedule is pressed; a blocked field disables it with the reason on the button.
- Repair quotes show cost, downtime and the orders unblocked as a list, so the repair decision is priced, not guessed.

## Screens and panels

- **Trafficability card:** moisture with a unit, a frozen flag, a fit verdict and the reason in plain words; the card stamps when the reading was taken.
- **Field map:** wet patches and frozen ground shading, with a text summary of the same for non-visual players.
- **Machine card:** wear as a percentage with a bar, fuel in litres, condition and the last job it ran.
- **Job preview:** the estimated wear and fuel for this pass on this field, the stuck risk band, and the next fit window as an estimate.
- **Queue:** each order with a chip - ready, blocked by field fit, blocked by machine, waiting for a window.
- **Empty state:** "Every field is fit and every machine is ready. Push the queue while the ground is good."

## Feedback and consequences

- **Before commitment:** the fit reason, the estimated wear and fuel, the stuck risk and the next fit window - the estimate is labeled.
- **After commitment:** a receipt with wear added, litres burned and the job result; a breakdown card if the machine went down.
- **Warnings:** a field near saturation, a freeze overnight, a machine close to a wear threshold, a queue building behind one wet field.
- **Never hide:** that the next fit window is an estimate, that the trafficability reading has an age, or that forcing a job has a real chance of a breakdown.
- **The deal is visible before commitment:** the preview shows wear added, litres burned and stuck risk for this pass, and the block reason for this field today, before Schedule.
- **In-dialog receipt:** the job receipt stays in the preview - wear after, fuel burned, time taken, or the block and its reason - plus a link to the breakdown card when one posted.

## Progression and unlocks

- **New player:** one field and one machine; a wet morning teaches the block and the wait.
- **Mid game:** a fleet, a frozen spell, and the choice between waiting and risking wear.
- **Later:** a season of patience compared with a season of forcing, in the summary.

## Failure and recovery

- "This field is saturated. Working it now would rut the soil and wear the machine." -> Wait, or preview the risk and decide.
- "The ground is frozen. Tillage is blocked until it thaws." -> Reschedule to the next window.
- "The machine broke down under the load." -> Repair from the card; the blocked order is listed.
- "No dry-day estimate is available yet." -> Show "Next fit window unavailable" with the reason, never a made-up date.

## Workers and automation

- Operators bind to machines through work orders; the desk shows the binding, the operator's skill and the shift.
- The scheduler is an assistant: it refuses or moves blocked work, and every move is visible with its reason.
- A repair work order lists the orders it will unblock, so the player can see the queue heal.

## Accessibility and comfort

- Keyboard path: field card -> machine card -> preview -> confirm, with focus restored after the dialog.
- Wet, frozen and fit are icon, text and pattern, never color alone; the map has a list equivalent.
- Moisture, wear, fuel and time carry units and tabular figures; estimates are tagged.
- Reduced motion: the wear bar snaps to its new value with a short highlight.
- Plain copy: "trafficability", "wear" and "stuck risk" are explained on first use.
- The preview dialog is keyboard complete: Escape returns to the queue with focus on the order, the confirm names the field and machine, and a blocked confirm is reachable but announces its reason.
- At 360 px the trafficability card and preview stack with no horizontal overflow, wet/frozen/fit are text plus icon, and the map's text summary matches the shaded areas (axe serious/critical clean).

## Player mental model and learnability

- **Prerequisites:** Wet soil is weak, heavy machines sink, and working wet ground damages both soil and equipment.
- **Likely misconception:** "A big machine can always get through." The preview exists to show the wear and stuck risk behind that assumption - and frozen ground is not automatically good either, since tillage can be blocked.
- **First success:** postponing one job and seeing the machine stay healthy and the field stay clean.
- **Teaching order:** field fit -> work window -> scheduling -> wear and fuel -> consequence.
- **Safe practice:** a practice field that dries in a day, with the preview and no permanent damage to the fleet.

## Usability risks

- **A stale trafficability reading is treated as current** - prevention: the card stamps the reading's age and re-check is one action; recovery: the receipt shows the conditions actually used.
- **Wear creeps up unnoticed** - prevention: the machine card shows the bar and the last job's contribution; recovery: the repair quote shows what is left.
- **A breakdown is blamed on bad luck** - prevention: the receipt names the wear and the mud that caused it; recovery: the history tab shows the pattern.
- **The next fit window is trusted as certain** - prevention: estimate styling and a weather band; recovery: the morning check is the settled answer.
- **A machine with no wear reading reads as pristine** - prevention: "wear unavailable" with its reason, and the stuck-risk band degrades to "unknown"; recovery: a machine check order fills the reading.
- **A blocked order looks like a lost order** - prevention: the queue chip says "blocked by field fit" with the next window; recovery: the order stays in the queue and resumes when the field turns fit.

## Emotional experience and pacing

- **Before:** eagerness to get into the field and clear the queue.
- **During:** the friction of waiting - and the temptation to force it.
- **After:** satisfaction after a clean job, or a wince at a rut and a repair bill.
- **Peak and ending:** the peak is the field turning fit and the queue moving without a breakdown; the ending is the fleet's condition at season close. Remove fiddly anger - a block always explains itself.

## Juice and feedback moments

- **Field fit flips to workable** (level 2): the trafficability card turns to fit and the queue chips wake; reduced motion: static change; sound: one soft ground-release tone, opt-in.
- **Wear posts after a job** (level 1): the machine bar ticks to the new value with the receipt line; reduced motion: final value; sound: none.
- **A machine breaks down** (level 2): the tile gets a down badge and the blocked order is named; reduced motion: static badge; sound: one low mechanical note, opt-in.

## Open questions

- How long is a player willing to wait before patience feels like nothing to do?
- Should forcing a wet job be allowed at all, or only previewed and refused?
- How much wear should be visible before it becomes a breakdown?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Trafficability shows moisture, frozen state and a reason, with the reading's age.
- [ ] A blocked job names the block and the next step instead of silently waiting.
- [ ] The job receipt shows wear and fuel for muddy or frozen work.
- [ ] The work window closes when the field is unfit.
- [ ] The next fit window is labeled as an estimate.
- [ ] No raw tool name, JSON or field/machine id appears on a player surface; the preview shows wear, fuel and stuck risk before commitment and the receipt reports them after.
- [ ] Moisture, wear and fuel are unit-labelled, the reading's age is stamped, and an unknown value is "unavailable", never zero wear or zero moisture.
- [ ] A blocked field or machine is a disabled option with a visible reason, and no default selection is blocked.
- [ ] The trafficability card and preview have no horizontal overflow at 360 px and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: a saturated field blocks scheduling with its reason, and a forced job posts wear and fuel on the receipt.

## Core dependencies (out of scope)

- Soil moisture, frozen state, trafficability and the reason are engine-owned; the UI displays them and never recomputes the verdict.
- Machine wear, fuel burn and breakdown settlement are engine authority; the UI shows the receipt.
- Scheduler gating and work-window rules are engine behaviour; the UI explains each decision and never overrides it.
- Any value the engine does not publish keeps an honest unavailable state with a reason.
