# Neighbour creek (Cedar Creek) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/workers-17-neighbour-creek.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

There is a creek along your south line, and it is both a neighbour and a responsibility. You keep your manure and your spray out of it, you respect the setback, and you keep your standing with the community that drinks and fishes from that water.

## Goals

- Make water setbacks a visible, enforced rule rather than a surprise rejection.
- Show the creek's location, distance and buffer on the map and in every relevant action.
- Make manure and spray decisions water-aware.
- Make standing and water quality consequences legible.
- Keep the interaction working: a water body is a counterparty key, not a character.

## Where it appears

- **Guided Farm:** the Neighbours card for Cedar Creek, the map with the water body and setback band, manure and spray planners, and water-rights notes.
- **Manual:** community, water and application tools in the tool browser.
- **AI cockpit:** a water-setback view with the gate result, distance and standing effects.

## Core loop

1. **Notice.** A manure or spray action says "Near Cedar Creek: setback applies".
2. **Choose.** Adjust the field, the rate, the buffer or the timing, or notify the relevant plain-language water contact.
3. **Confirm.** The preview shows the distance, the required setback and whether the action passes.
4. **See.** The application proceeds or is refused, and the creek card records the interaction.
5. **Next.** Recover from a complaint, or keep the buffer for the next application.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View the creek | Neighbours directory | card | Detail with distance, bearing, water-body flag and standing |
| Apply manure near water | Manure tool | field, rate, buffer | Setback gate result and preview |
| Spray near water | Spray planner | field, product, buffer | Drift/buffer check with the creek |
| Adjust setback | Application dialog → Setback | distance | Gate recalculates |
| Respond to a complaint | Creek card → Complaints | response | Standing effect with a reason |
| Check water rights | Water card | none | Right, limits and any curtailment |
| Pick a field | Manure or spray dialog → Field | field from the named list with its distance to the creek | Fields inside the setback show blocked with the distance |

## Screens and panels

- **Creek card:** "Cedar Creek, water body", 0.4 km south, standing band, and a plain-language note that setbacks apply.
- **Map:** the water line, the setback band and the fields that touch it.
- **Application gate row:** a pass or blocked row inside manure and spray dialogs, with the distance and the required setback.
- **Complaint history:** runoff, odour or drift entries with responses.
- **Water rights card:** your right, its limits and current status.
- **Empty state:** "No interactions yet. Applications near the creek will apply the water setback."

## Feedback and consequences

- **Before commitment:** the exact setback check, the distance, and what changes if you move the buffer.
- **Warnings:** "Cedar Creek is 0.4 km south. The setback isn't met." "Runoff risk is high after rain."
- **After commitment:** the application result, a standing delta if a complaint occurs, and a journal line.
- A blocked application is non-destructive: no input is consumed.
- **The deal, visible before commitment:** the gate row already carries the check; restate field, rate, buffer, distance and required setback in one summary above Confirm.
- **In-dialog receipt:** a passed or refused application stays in the dialog with the consumed inputs (or none), the standing change and "Try another field", so the result is not only a journal line.

## Progression and unlocks

- **First week:** the creek appears on the map and in the directory.
- **First manure or spray near water:** the setback explainer.
- **First complaint:** the response and repair path.
- **Later:** water rights, drought curtailment and water-quality programs.

## Failure and recovery

- **Setback blocked:** "Move the application further from the creek or choose another field." Buttons: Adjust, Change field.
- **Runoff complaint:** "A runoff complaint was filed. Standing dropped." Buttons: Respond, Add buffer, Review storage.
- **Missing key:** the card explains that this neighbour can't be reached and keeps the last known state.
- **Standing collapse:** the band drops and the card lists the causes and possible repairs.

## Workers and automation

- Application decisions read the water neighbour's distance and water-body flag; the operator or driver executing the job sees the same gate.
- No automatic buffer override. Automation can only apply within the gate.
- Standing bands match the rest of the game.

## Accessibility and comfort

- The water setback is shown as a number and a map band, not just a color.
- Distances follow the player's unit setting.
- Gate rows are icon plus text.
- The map has a list equivalent for the fields and their setback status.
- Reduced motion removes water animation.
- Complaint dialogs explain the complaint kind before the response options.
- The gate row, field picker and buffer control are keyboard-complete, the application dialog fits 360 px with no horizontal overflow, and the field and setback controls keep 44 px targets.
- Axe is clean of serious/critical violations in the manure dialog, and the gate row's accessible name states pass or blocked plus the distance and required setback, matching the visible text.

## Player mental model and learnability

- **Prerequisites:** the student can read a Neighbours card and a field map, and knows a manure or spray application has a field, a rate and a buffer.
- **Likely misconception:** the creek is scenery, not a counterparty. The creek card must say "water body - setback applies" and draw the setback band on the map before the first application.
- **First success:** apply manure to a field away from the creek, then widen the buffer on a near-creek field and watch the gate row flip from blocked to pass with the distance shown.
- **Teaching order:** find Cedar Creek on the map, meet the setback in one blocked application, adjust the buffer or field, respond to a complaint, then water rights.
- **Safe practice:** the application dialog previews the gate without consuming inputs, so a blocked attempt costs nothing and can be retried.

## Usability risks

- **Applying inside the setback without noticing** - prevention: the gate row sits in the dialog with the distance and the required setback; recovery: Adjust or Change field keeps the product and rate values.
- **Reading a standing drop as a random penalty** - prevention: the creek card lists the cause (runoff, odour, drift) beside the delta; recovery: Respond, Add buffer or Review storage from the complaint card.
- **Trusting the map band alone for distance** - prevention: the distance is written in the player's unit setting beside the band; recovery: the gate row recomputes as the buffer changes.
- **A refused application looking like it consumed inputs** - prevention: the receipt line says "No inputs used" after a block; recovery: the dialog keeps the field, rate and buffer for a retry.
- **A unit mismatch between the map and the gate row** - prevention: both follow the player's unit setting and label it ("150 ft"); recovery: changing the setting re-renders both values together.

## Emotional experience and pacing

- **Before:** mild worry - "is this field too close to the water?".
- **During:** careful adjustment; a blocked row should feel like a guardrail, not a scolding.
- **After:** responsibility satisfied when an application passes with buffer to spare, or resolve when a complaint is answered.
- **Peak and ending:** the first passed gate on a near-creek field is the peak; the complaint reply that restores standing is the ending. Remove shame - a block is a rule, not a failure.

## Juice and feedback moments

- **Setback gate row** (level 1): the row shows a pass or blocked icon, the distance and the required setback; reduced motion: same; sound: none.
- **Buffer slider on the map** (level 1): the band widens or narrows while the numeric distance updates; reduced motion: number updates only; sound: none.
- **Complaint resolved** (level 2): the standing band ticks up once with the reason line; reduced motion: static band with the delta text; sound: none.

## Open questions

- Do students read "water body" as a relationship, or do they need a visible agency or contact behind the creek card?
- Is a hard block at the gate clearer than a warning with an override, given that no bypass is allowed?
- How often should post-rain runoff risk move the gate, and does that teach or just annoy?

## Acceptance criteria

- [ ] A student applying manure near the creek sees the setback requirement before committing.
- [ ] A blocked application names the creek, the distance and the fix.
- [ ] Standing changes are visible with a reason.
- [ ] The water body is shown as a counterparty with a working relationship, not a persona.
- [ ] No application near water can bypass the gate.
- [ ] No raw tool name, JSON or water-body id appears on the creek card; it says "Cedar Creek, water body - setback applies".
- [ ] The buffer and field values are bounded and unit-labelled, and the required setback is shown beside the chosen buffer.
- [ ] The application summary restates field, rate, buffer, distance and gate result before confirm, and a pass or refusal ends in an in-dialog receipt.
- [ ] A refused application states "No inputs used" and keeps the entered values for a retry.
- [ ] At 360 px the dialog does not overflow horizontally, axe is clean of serious/critical violations, and a test names the setback gate block.

## Core dependencies (out of scope)

- Setback distances, runoff and drift risk, standing deltas, water-right limits and curtailment are engine rules. The UX shows them.
- The creek catalog entry (0.4 km south, water-body flag) is catalog data; the UX reads it.
