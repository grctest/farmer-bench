# Heavy-rain crusting farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/01-heavy-rain-crusting-farmer.md`. Focus: the Guided Farm experience of rain-crusted soil, lost emergence and the replant decision.

## Player fantasy

You planted into a dry week and then the sky opened. The soil baked into a crust, and what was a promising stand is now a decision: wait, or spend seed and fuel again. You want to *see* the crust, understand exactly what it cost you, and choose a replant with numbers instead of vibes - the way a real grower reads a field after a hard rain.

## Goals

- **Read the risk before planting**: recent rain, soil temperature and trafficability on the field card, so planting into a rain-prone window is a choice, not an accident.
- **See the crust when it happens**: a post-planting heavy-rain day visibly reduces emerged stand and shows the loss - not a notice that says "hmm, something happened".
- **Assess the population**: emerged plants against the target population, with the replant trigger shown and the reason it fired (or did not).
- **Replant deliberately**: see the second seed cost, the labour and the new window before confirming.
- **Follow the stand to harvest**: the final population feeds the yield, and the crust penalty is reconciled in the harvest summary - never silently dropped.
- **Learn the lesson**: the season recap says whether avoiding or replanting the crust paid, so next year's planting window is informed.

## Where it appears

- **Guided Field:** the crop desk field card (rain, soil temperature, trafficability, emergence, population), a Crust event card after a heavy-rain day, the replant dialog, and the harvest summary.
- **Manual:** the field-status, climate and planting tool forms - brief.
- **AI cockpit:** the field view with the calls and their deltas - brief.

## Core loop

1. **Notice** the forecast and the field: rain expected? soil workable? warm enough to plant?
2. **Choose** to plant now, wait, or plant a different field.
3. **Confirm** the planting pass with the window and risk in view.
4. **See** the rain land and the emergence loss post: crust severity, emerged stand, lost plants.
5. **Decide**: keep the stand, or replant with a fresh stand and new costs - then carry the result to harvest.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Plant a field | Season wizard > Plant | Field, crop, seed rate | Plants in the window; soil-temp gate and stand factors shown |
| Watch the rain | Field card | - | Shows the rain day, crust severity and emergence change |
| Read the population | Field card > Emergence | - | Emerged vs target population, replant trigger state and reason |
| Replant | Crust card > Replant | Field, seed rate | Books a replant pass with second seed, labour and fuel previewed |
| Keep the stand | Crust card > Keep | - | Records the decision and keeps the current stand with its loss |
| Harvest | Crop desk > Harvest | Field, machine, operator | Shows final population feeding yield and reconciles the crust loss |
| Review the season | Season recap | - | Compares avoid, keep and replant outcomes |

- **Replant dialog controls:** the field is a named label, never a typed id; seed rate is a bounded number - seeds/ac with min, max, step - defaulted to the field's original planting rate; the planting window is a date picker bounded to the crop's remaining season and defaulted to the next dry, trafficable day; machine and operator are pickers grouped Available / Busy / Off shift, with a busy option disabled and its reason in text.

## Screens and panels

- **Field card rain block:** 7-day rain band, last significant rain, soil temperature, trafficability with its reason.
- **Crust event card:** severity band, emerged stand before/after, the loss as plants and as a percent, and the two honest choices (keep or replant) with their costs.
- **Population meter:** emerged plants against the target, with the replant trigger line marked on the meter.
- **Replant dialog:** second seed cost, machine and labour hours, new planting window, and the expected stand after replant.
- **Harvest summary:** final population, yield effect, and a line for the crust-attributed loss.
- **Empty state:** "No crust events this season. Heavy rain after planting is the risk to watch."

## Feedback and consequences

- **Before commitment:** planting window position, soil-temp gate, rain risk band, and the replant trigger threshold.
- **After commitment:** the rain event with emergence loss, the updated stand, and the journal line naming rain, field and loss.
- **Warnings:** heavy rain forecast in the next 2 days, soil below the temperature gate, trafficability blocked, replant trigger near.
- **Never hide:** the emergence loss number, the replant cost, or the fact that waiting has a cost too (window, frost).

- **In-dialog receipt:** the replant confirmation ends on a receipt - seed spent, labour and fuel lines, cash after, the new window and the expected stand - with "Do another field" and "Done"; keeping the stand gets a short receipt too, naming the cost it avoided and the loss carried to harvest.

## Progression and unlocks

- **New player:** plant, watch rain, read emergence - the crust card appears the first time it happens.
- **Mid game:** the replant decision with costs; the population meter and trigger.
- **Later:** multi-field comparison of replant outcomes in the season recap.

## Failure and recovery

- "The field is too wet to replant today. The next dry window is in 2 days." -> Plan the replant.
- "Replanting now would miss the window for this crop. Consider a shorter-season variety." -> Open the variety picker.
- "The stand is below target but above the replant trigger: keeping is the cheaper choice." -> The card states the comparison.
- "You kept the stand: the crust loss is carried into yield and shown at harvest." -> The harvest summary is the receipt.

## Workers and automation

- Replant is a work order: machine, operator and crew shown, queued in the plan, with what it waits on.
- The crew panel shows who is free; a replant cannot silently take a busy operator.

## Accessibility and comfort

- Keyboard path field -> crust card -> replant dialog -> confirm.
- Severity, trigger and cost are icon + text, never color alone.
- Population and loss are shown with units and tabular figures.
- Reduced motion: the emergence loss number snaps to its value.
- Plain copy for crust, emergence and population.

- At 360 px the replant dialog stacks each cost line under its label and the crust card's severity band wraps, with no horizontal overflow; Confirm and Cancel stay 44 px targets in the footer.
- Axe clean with the crust card and the replant dialog open; the severity band's accessible name is the word ("severe"), and the population meter is announced as "emerged 18,400 of 26,000 plants", matching the visible figures.

## Player mental model and learnability

- **Prerequisites:** seeds need soil contact and warmth to emerge; heavy rain can cap the soil.
- **Likely misconception:** rain is always good. After planting, a hard rain can be the most expensive weather of the year. The crust card exists to break that assumption with the actual number.
- **First success:** seeing the population meter and understanding why the trigger did or did not fire.
- **Teaching order:** rain -> crust -> emergence loss -> population -> trigger -> replant cost -> harvest reconciliation.
- **Safe practice:** practice mode; the first crust event is small; replant is previewed and cancelable.

## Usability risks

- **The crust loss looks like a random yield drop later** - prevention: attribute it at the event and again in the harvest summary; recovery: the history tab names the event.
- **The replant trigger is taken as an order** - prevention: the card presents the comparison (cost versus expected gain), never "you must replant"; recovery: keep the stand and see the result.
- **Replant cost is underestimated** - prevention: seed, fuel and labour lines in the dialog; recovery: the receipt reconciles.
- **Rain band read as certain** - prevention: the forecast shows a band and an estimate label; recovery: the 7-day table.

- **A disabled Replant with no visible reason** - prevention: when the field is too wet or the window has closed, the button stays in place with the reason and the next dry day written beside it; recovery: the dialog offers "plan the replant for the next window" instead of a dead end.
- **A missing emergence assessment read as zero stand** - prevention: the card says "assessment pending - no count yet" in words, never a 0; recovery: it names the next assessment day.

## Emotional experience and pacing

- **Before:** optimism - the field is planted and the forecast looked fine.
- **During:** a sting when the rain lands, then focus while reading the numbers.
- **After:** resolve. Either "I replanted and it was worth it" or "I kept it and understood why" - both satisfying if the numbers are honest.
- **Peak and ending:** the replant decision is the peak; the harvest reconciliation is the ending. Remove panic: no red flashing, no auto-choice.

## Juice and feedback moments

- **Rain lands on the field** (level 2): the field tile darkens and the crust badge appears; reduced motion: badge only; sound: a soft rain bed, opt-in.
- **Population meter updates** (level 2): the meter settles on the new stand with the trigger line marked; reduced motion: final value; sound: none.
- **Replant pass completes** (level 3): the fresh stand fills the meter and the field turns green again; reduced motion: final meter; sound: one engine pass, opt-in.

## Open questions

- Is the replant trigger best shown as a meter line, a card, or both?
- How many days after the rain should the crust card appear - immediately, or after the emergence assessment?
- Does the yield effect of crusting need to be visible earlier than harvest to be teachable?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The field card shows recent rain, soil temperature and trafficability before planting.
- [ ] A heavy-rain day after planting visibly reduces the emerged stand.
- [ ] The replant trigger is visible with its reason when it fires.
- [ ] Replanting previews second seed, labour and the new window.
- [ ] The crust loss is reconciled in the harvest summary, not silently dropped.

- [ ] No raw tool name, JSON or field id appears on the crust card or the replant dialog; the field is named, not numbered.
- [ ] The replant seed rate is bounded (seeds/ac, min-max-step) and defaulted from the original planting; every cost line carries its unit.
- [ ] The replant dialog shows seed, labour, fuel, window and expected stand before Confirm, and ends in a receipt.
- [ ] A disabled Replant states its reason in text; Escape closes the dialog and focus returns to the crust card.
- [ ] A test names the behaviour: a heavy-rain day lowers the emerged stand, and the harvest summary still reconciles the crust loss.

## Core dependencies (out of scope)

- Crusting emergence loss, stand factors and the replant trigger are engine calibration; the UI displays them.
- Daily weather generation and soil physics decide the rain event and the crust; the UI attributes it.
- Harvest yield settlement remains engine authority.
