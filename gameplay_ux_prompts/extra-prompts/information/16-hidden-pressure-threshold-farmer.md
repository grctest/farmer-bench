# Hidden-pressure-threshold farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/information/16-hidden-pressure-threshold-farmer.md`. Focus: the Guided Farm experience of scouting noisy wildlife and pest signs, judging them against an economic threshold, treating when it pays, and never being shown the hidden pressure draw underneath.

## Player fantasy

You are the farmer walking the fence line at dusk, reading tracks and droppings and a few nervous birds. You know you never see the whole picture - only signs - but you can weigh them against what a treatment costs and what a crop is worth. You want the game to respect that: give you honest, noisy sightings, a threshold you can understand, and a treatment that visibly earns its keep.

## Goals

- **Scout honestly:** sightings are noisy estimates with a source, a confidence and an age - never a hidden count.
- **Understand the threshold:** the economic threshold is explained in money and damage, not just a number.
- **Treat when it pays:** the treatment recommendation appears when the threshold is crossed, with the cost and the expected benefit.
- **See the effect:** after treatment, the pressure sign and the crop risk visibly change.
- **Keep determinism:** the same seed reproduces the same pressure and the same decisions.
- **Never leak the draw:** no tooltip, alert or journal line reveals the hidden pressure.

## Where it appears

- **Guided Farm:** the wildlife board in the farm desk, the field scouting card, the threshold meter on the treatment dialog and the scouting history drawer.
- **Manual:** the `scout_wildlife`, `scout_field`, `get_wildlife_status` and `get_scouting_history` forms with a field picker - brief.
- **AI cockpit:** the scouting calls with their noisy sightings and the treatment decision with the threshold cited - brief.

## Core loop

1. **Notice** the wildlife board: a fresh sighting and an aging one.
2. **Scout** a field and read the noisy sign: species, band, confidence, age.
3. **Compare** the sign with the economic threshold meter.
4. **Choose** a treatment - spray, install a control, or wait.
5. **Confirm** the cost and the expected effect in the action dialog.
6. **Re-scout** and see whether the sign and the crop risk moved.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Scout wildlife | Wildlife board | Field | Returns a noisy sighting with confidence and age |
| Scout a field | Field card | Field | Returns crop-specific signs and a pressure band |
| Read status | Wildlife board | Field | Shows the current band and the latest sightings |
| Install control | Treatment dialog | Field, type | Charges the cost and places a control |
| Spray | Treatment dialog | Field, product | Charges the cost and applies the treatment |
| Review history | Scouting drawer | Field | Lists past sightings, thresholds and treatments |
| Choose a field | Wildlife board | Field | Picker of fields with their latest sighting age and band, never a raw field id |
| Set treatment quantity | Treatment dialog | Amount, unit | Bounded whole-number amount with a unit and a default from the field acres; the cost updates live |

## Screens and panels

- **Wildlife board:** cards per field with a pressure band ("low", "watch", "over threshold"), the latest sighting age and a one-line recommendation.
- **Sighting row:** species or sign, a band rather than a count, a confidence chip, an age chip and the source scout.
- **Threshold meter:** a horizontal gauge with the economic threshold marked and a money label ("treatment pays above this line").
- **Treatment dialog:** the recommended action, its cost, the expected pressure reduction and a withdrawal or safety note if one applies.
- **Scouting history:** a timeline of sightings and treatments with the band at each point.
- **Empty state:** "No sightings yet. Scout a field in the morning phase to start a history."

## Feedback and consequences

- **Before commitment:** the treatment dialog shows the cost, the threshold position and the expected effect, labelled as expected.
- **After commitment:** a journal line "Installed a fox control at field 2: $140; pressure expected to ease".
- **After re-scouting:** the band and the crop risk update, and the history records the change.
- **Warnings:** "This sighting is old" and "The threshold is close - a second sighting would help".
- **Never hide:** the confidence, the age, the source, or the fact that a band is an estimate.
- **Deal visible before commitment:** the treatment dialog shows the cost, the threshold position before and after treatment, and any withdrawal note before the player confirms; the expected effect is labelled an estimate.
- **In-dialog receipt:** after treatment, the dialog keeps a receipt with the treatment, the cost, the field in words, the band before and after (or "awaiting re-scout") and the day; it stays until dismissed.

## Progression and unlocks

- **New player:** one field, one species, a simple low/watch/high band.
- **Early:** the threshold meter appears with its money explanation.
- **Mid:** multiple species and two treatment types.
- **Later:** the history shows seasonal patterns and the value of scouting before treating.

## Failure and recovery

- "No recent sighting for this field." -> the card offers a scout action.
- "The threshold is not crossed; treatment would likely cost more than it saves." -> the recommendation says wait.
- "This control is already installed here." -> offers a different field or a maintenance action.
- "The treatment did not reduce the sign yet." -> the history explains the delay and suggests a re-scout.
- Every failed treatment leaves cash and the field unchanged.

## Workers and automation

- Scouting and treatment can be work orders; the panel shows the assigned hand and the days.
- An automation may flag a field over threshold, but the treatment always needs the player's confirmation.
- The history keeps the worker, the day and the cost for every treatment, so a later shift can audit it.

## Accessibility and comfort

- The threshold meter has a text value and the threshold line labelled in words.
- Bands are words plus a shape, never colour alone; confidence and age are text chips.
- Costs carry currency units and the expected effect carries its unit ("attempts per night").
- Reduced motion: the meter needle moves without a spring; sound is opt-in.
- The board and history are keyboard navigable, with focus returning to the field card.
- "Economic threshold" is explained once as "the pressure level where treating costs less than the damage".
- Keyboard path: the board opens a field card, Enter opens the treatment dialog, Escape returns focus to the field card; the history timeline is arrow-key navigable.
- 360 px: the threshold meter and history reflow without horizontal overflow, the scout and treat buttons are 44 px targets, and axe reports no serious/critical violations; the meter's accessible name states the band, the threshold and the money line, matching the visible label.

## Player mental model and learnability

- **Prerequisites:** the student knows signs are not the same as counts and that treatment costs money.
- **Likely misconception:** "A sighting is the true number of pests." The sighting row says "estimate" and shows a band and confidence.
- **First success:** scouting one field, crossing the threshold and seeing a treatment pay off.
- **Teaching order:** what signs mean -> how noisy they are -> what the threshold is -> what treatment costs -> what changes after.
- **Safe practice:** Practice mode with fixed sightings and free treatments, so the threshold can be explored.

## Usability risks

- **A noisy sighting is read as an exact count** - prevention: every sighting is a band with confidence and age; recovery: a second scout narrows it.
- **The threshold is treated as a hard rule** - prevention: the meter explains it as an economic line, not a law; recovery: the dialog shows cost versus expected benefit.
- **Treatment is chosen before scouting** - prevention: the threshold meter is empty until a sighting exists; recovery: the dialog offers a scout.
- **Trust risk: the hidden draw leaks through a hint** - prevention: no UI element shows a raw count and the history stores bands only; recovery: the player can report a suspicious value.
- **A missing sighting read as zero pressure** - prevention: "no sighting yet" is its own state, never "low"; recovery: the board offers a scout.
- **An estimate dressed as settled: the expected pressure drop shown as fact** - prevention: the "expected" label and the history's actual result; recovery: re-scout.
- **A disabled treatment with an invisible reason** - prevention: an installed control or empty product stays listed with the reason on its face; recovery: pick another field or product.

## Emotional experience and pacing

- **Before:** the alert attentiveness of a walk at dusk.
- **During:** the judgment call between waiting and spending.
- **After:** either relief when the sign drops or an honest lesson when it does not.
- **Peak and ending:** the peak is a field just over threshold where treatment clearly saves the crop; the ending is a history that reads like a season of good calls. Remove the feeling that the game is hiding a number you deserve to see.

## Juice and feedback moments

- **Threshold crossed** (level 2): the meter's marker lights and the recommendation card appears; reduced motion: static marker; sound: one low alert tone, opt-in.
- **Treatment applied** (level 2): the field card shows the control and the cost stamp; reduced motion: static; sound: a soft mechanical thunk, opt-in.
- **Pressure drops after re-scout** (level 3): the band falls with the old band ghosted behind; reduced motion: static comparison; sound: a short relieved chord, opt-in.

## Open questions

- Should students see a numeric band, or only low/watch/high words?
- Is the threshold easier to understand as money or as a damage estimate?
- How long should a treated field take to show a change before it feels broken?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every sighting shows its source, confidence and age as a band, never a hidden count.
- [ ] The economic threshold is visible and explained in money terms.
- [ ] A treatment changes the pressure sign and the crop risk in the history.
- [ ] The same seed reproduces the same sightings and treatment decisions.
- [ ] No raw pressure value, hidden draw, tool name or JSON appears on the board, meter or history; the band is the most precise value shown.
- [ ] The threshold meter always shows the threshold in money and the current band in words, never colour alone.
- [ ] The treatment dialog shows cost, threshold position and the labelled expected effect before commitment, and a receipt after.
- [ ] With no sighting the board says "not scouted" rather than "low", and a disabled treatment states why.
- [ ] A test names the determinism and no-leak rule: the same seed reproduces the same band, and no player surface contains the raw draw.

## Core dependencies (out of scope)

- Hidden pressure, noisy observation, the economic threshold and the seeded wildlife stream are engine-owned; the UI displays only the published bands and never derives the draw.
- Treatment effects and their settlement are engine-owned; the UI shows the cost and the resulting sign.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
