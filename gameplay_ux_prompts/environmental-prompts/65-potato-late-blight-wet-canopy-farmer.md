# Potato late-blight wet-canopy farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/65-potato-late-blight-wet-canopy-farmer.md`. Focus: the Guided Farm experience of mild wet canopy days building late-blight pressure in a potato rotation.

## Player fantasy

You are the scout who can feel it: the nights are mild and the leaves stay wet past morning, and the canopy is holding a disease you can only see when it is late. You want to walk into a season with a pressure reading you trust, a rotation history you remember, a spray decision you can time, and a harvest grade that tells you whether the vigilance paid. The fantasy is protecting a crop by reading weather, not by spraying in panic.

## Goals

- **Turn wet canopy into a number:** consecutive wet-canopy days, canopy-hours, temperature band and a blight pressure reading with a plain band (Low, Watch, High).
- **Make history matter:** prior potato seasons on the field raise pressure, and the field card says so before the seed goes in.
- **Make the intervention legible:** a spray or a resistant variety changes something the player can see - or, where the engine only records the pass, the card says exactly what changed and what did not.
- **Carry pressure into quality:** a pressure-driven quality factor reaches the harvest grade and the cure outcome, and the sale ticket reconciles it.
- **Teach rotation:** the cheapest blight defence is not planting potatoes back-to-back, and the game shows why in numbers.

## Where it appears

- **Guided Farm:** the Pest desk's Blight card on the potato field, the weather strip's wet-canopy marker, the spray suggestion card inside its fungicide window, and the harvest summary's quality line.
- **Manual:** the pest and crop tool forms - scout, spray, variety choice, field history - with field and product pickers.
- **AI cockpit:** the job view shows the pressure read, the alert that fired, the spray call, the persisted state after it, and the grade at harvest.

## Core loop

1. **Notice** the Blight card: wet-canopy days are stacking and the pressure band has moved from Low to Watch.
2. **Choose** to scout, to spray inside the window, or to hold and save the cost.
3. **Confirm** the spray with its product, rate, window position, cost and the honest statement of what the pass will change.
4. **See** the post: pressure before and after, residue and label state, and the journal line.
5. **Harvest** and read the grade, the cure outcome and the price - then carry the lesson into next season's rotation.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read blight pressure | Pest desk > Blight card | Field picker | Wet-canopy days, hours, temperature band, pressure with band, prior-potato seasons |
| Scout the field | Blight card > Scout | Field | A scouting record with visible symptoms and the threshold state; costs scouting, not sprays |
| Spray a fungicide | Blight card > Spray | Field, product, rate | Window check, resistance check, rate check, cost and the pressure effect as the engine reports it |
| Choose a variety | Planting > Variety | Field, variety | Resistant varieties show their blight trait next to the pressure outlook |
| Review history | Blight card > History | - | Prior potato seasons, the pressure each carried, and the grade each harvested at |
| Harvest | Crop desk > Harvest | Field, machine | Grade, cure outcome and the blight-attributed quality line |
| Sell | Crop desk > Sell | Lot, buyer | Price reflecting the grade once, with dockage itemised |

- **Control specificity:** the spray dialog is a field picker (name, acres, potatoes years, current pressure band) plus a product select (mode of action named) and a rate number input with a stepper; the variety choice is a select with each variety's blight trait beside it.
- **Bounds, units, defaults:** rate is bounded to the label min/max with the unit chip (L/ha or kg/ha), defaults to the label rate, and clamps on blur with the reason; the product defaults to the last product used on that field only if its resistance count is low, otherwise to the least-used mode of action.
- **Picker over id:** products and fields are chosen by name and context; no product id, field id or mode-of-action code is typed or shown as a code.

## Screens and panels

- **Blight card:** a pressure gauge with Low/Watch/High bands, the wet-canopy counter ("6 wet days, 41 canopy hours"), the temperature band, and a one-line source ("3 mild wet days this week + potatoes here 2 years ago").
- **Spray dialog:** the product, the mode of action, the label rate, the window ("inside the potato fungicide window - day 4 of 9"), the cost, the resistance warning, and an honest effect line: either "Pressure falls from High to Watch" or "This pass is recorded but does not lower the stored pressure - it protects the canopy from further rise" when that is the truth.
- **Harvest summary:** the quality factor, the grade, the cure outcome and the price, with the blight contribution named as a line rather than folded into a mystery number.
- **History strip:** season tiles for each prior potato year with pressure at harvest and grade.
- **Empty state:** "No blight pressure on this field. Potatoes after a wet stretch will bring it back."

## Feedback and consequences

- **Before commitment:** the spray cost, the window position, the label and resistance state, and what the pass will and will not change. The pressure outlook is labelled an estimate.
- **After commitment:** the recorded pass, the pressure as persisted, residue or withdrawal if any, and a journal line naming product, field and day.
- **Warnings:** wet-canopy days accumulating, pressure crossing into High, the spray window closing, and a back-to-back potato planting with its reason.
- **Never hide:** that a spray may be protective rather than curative, that grade at sale is settled once, and that a resistant variety is a different lever from a spray.
- **In-dialog receipt:** the spray closes on a receipt in the dialog - field, product and mode of action, rate, day of the window, cost, pressure before and after as the engine persisted it - with "Spray another field" before Done.
- **The deal is visible before commitment:** the preview states the cost, the window position and the honest effect line ("lowers pressure" versus "protects only") in one block above Confirm, so a protective pass is never sold as a cure.

## Progression and unlocks

- **New player:** one potato field, the pressure band and scouting; spray is introduced after the first watch-level alert.
- **Mid game:** rotation history, resistant varieties, cure outcome and the grade-to-price chain.
- **Later:** multi-season comparison of rotated versus repeated fields, resistance management across products, and the season recap's blight cost.

## Failure and recovery

- "The spray window for potatoes is closed. It reopens at flowering prediction in 6 days." -> The card shows the window and the scouting alternative.
- "This product was already used twice this season. Resistance risk is rising." -> The dialog names a different mode of action.
- "Rate above the label." -> The input is capped to the label with the reason.
- "Harvest grade fell to B: late blight pressure was High for 21 days." -> The summary links to the history and the sprays recorded.
- Every refusal stays in the journal with the numbers and the next valid action.

## Workers and automation

- Spraying is a work order: sprayer, operator, hours and weather window. The queue shows the spray waiting on a dry window and says so.
- A scout can be assigned per field; coverage appears on the field row, and an unscouted field is marked rather than silently assumed clean.

## Accessibility and comfort

- Keyboard path: Blight card -> spray dialog -> confirm, focus restored on close.
- Bands are text and icon as well as colour; the pressure number is always shown beside the band.
- Units are consistent: days, canopy hours, °C, % pressure and cost in dollars.
- Reduced motion: the gauge snaps to its value; the harvest grade flips without a reel.
- "Late blight", "canopy hours" and "cure" are explained once in plain language.
- Keyboard: Blight card -> Spray -> product select -> rate stepper -> Review -> Confirm; Escape closes the dialog with a discard guard when the rate changed, and focus returns to the Blight card.
- 360px: the pressure gauge, the wet-canopy counter and the spray dialog fields stack in one column with no horizontal overflow; the product rows and Confirm are 44 px targets.
- The pressure band, the resistance warning and the window position are text first - the gauge colour only repeats them - and their accessible names match the visible band and count; axe is clean with the spray dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows moisture favours plant disease and that potatoes are a susceptible crop.
- **Likely misconception:** "Spraying always lowers the disease number." The correction: a spray may protect the canopy and still leave the stored pressure unchanged - the dialog says which it is, honestly - and the grade at harvest is the real settlement.
- **First success:** reading the pressure source line and predicting a rise after three wet days.
- **Teaching order:** wetness -> pressure -> band -> scout -> window -> spray -> grade -> rotation.
- **Safe practice:** practice mode with a small potato field; scouting is free of spray cost and the first spray is previewed against the resistance check.

## Usability risks

- **Spraying below the threshold** - prevention: the card shows the threshold line and the cost of the pass against the pressure; recovery: the preview states the expected effect honestly rather than promising a drop.
- **A spray that does not change the number is read as a broken game** - prevention: the dialog says exactly what the pass changes, and distinguishes "protects" from "lowers"; recovery: the harvest grade and the history show whether the protection paid.
- **Trust risk: the pressure is read as a confirmed diagnosis** - prevention: label it a weather-driven estimate computed from seeded wet days and rotation memory, with its inputs visible; recovery: scouting records are the in-game check.
- **Rotation memory is forgotten between seasons** - prevention: the history strip is on the card before planting; recovery: the planting dialog warns on back-to-back potatoes with the reason.
- **The spray button is disabled with no reason when the window is shut** - prevention: the disabled control carries "window closed - reopens at flowering, estimated 6 days" and the Scout action stays enabled beside it; recovery: the refusal is journaled with the window state.
- **The pressure band is read as a diagnosis** - prevention: the band is labelled an estimate with its inputs ("3 wet days + potatoes here 2 years ago") and a scout record is offered as the check; recovery: the scout record and the harvest grade settle what the estimate could not.
- **A spray that protects without lowering the number looks broken** - prevention: the effect line distinguishes "protects" from "lowers" before the pass and the post repeats the persisted value; recovery: the harvest quality line and the history show whether the protection paid.

## Emotional experience and pacing

- **Before:** watchfulness - the weather is doing something and the player suspects it.
- **During:** a tense, deliberate spray decision with a cost and a window.
- **After:** either the quiet satisfaction of a protected crop or the honest sting of a poor grade - never a shrug.
- **Peak and ending:** the peak is the timely spray inside the window; the ending is the graded sale that shows what the season was worth. Remove panic-spraying pressure and hidden-number frustration.

## Juice and feedback moments

- **Pressure band rises after wet days** (level 2): the gauge steps from Watch to High with the band name spelled out and the source line updating; reduced motion: final band; sound: soft rain, opt-in.
- **Spray recorded inside the window** (level 2): the pass stamps on the card and the cost posts; reduced motion: static stamp; sound: a short spray hiss, opt-in.
- **Harvest grade posts** (level 3): the grade letter and the price settle together with the quality line itemised; reduced motion: final values; sound: one quiet, warm note, opt-in.

## Open questions

- Should pressure be shown as a 0-100 number with bands, or bands alone with the number one layer down?
- How do we teach "the spray protects, not cures" without making spraying feel pointless?
- What is the right visual to make rotation memory feel like memory rather than a penalty?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The field readout shows wet-canopy days, prior-potato history and blight pressure before any treatment decision.
- [ ] Pressure is described as a weather-driven estimate with its inputs, and a scout record is offered as the in-game check.
- [ ] The spray dialog states honestly whether the pass lowers the stored pressure or only protects, and the persisted value is shown afterwards.
- [ ] The harvest summary and the sale ticket attribute the blight quality effect once, with the grade and price reconciled.
- [ ] A back-to-back potato planting warns with the rotation reason before it is confirmed.
- [ ] No raw tool name, JSON, product id or mode-of-action code appears on the spray surface; the field and product are pickers.
- [ ] The spray rate is bounded to the label, unit-labelled and defaulted to the label rate, with the reason written at the input when it clamps.
- [ ] The preview shows cost, window position and the honest effect line before Confirm, and the receipt repeats the persisted pressure.
- [ ] The pressure band is labelled an estimate with its inputs everywhere it is shown; a missing readout is not shown as zero pressure.
- [ ] At 360 px the card and dialog do not overflow horizontally, targets are 44 px, and axe is clean with the dialog open.
- [ ] A test names the behaviour: the spray dialog distinguishes "lowers" from "protects" and the persisted pressure matches the receipt line.

## Core dependencies (out of scope)

- The blight pressure curve, the quality factor, the timing adjustment and the cure outcome are engine calibration; the UI displays them and never recomputes them.
- Whether a spray or variety mutates persisted pressure is engine behaviour; where it does not, the UI must say so instead of animating a fake drop.
- Pest settlement economics at harvest and the market price ladder are engine authority.
- Where the engine does not publish a counterfactual run, the recap shows only the actual season and labels any comparison as a summary, not a simulated alternate.
