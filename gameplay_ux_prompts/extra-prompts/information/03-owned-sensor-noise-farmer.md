# Owned-sensor-noise farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/information/03-owned-sensor-noise-farmer.md`. Focus: the Guided Farm experience of buying a sensor, seeing its readings get tighter, and watching the advice that depends on it change - while the purchase still counts as farm capital.

## Player fantasy

You are standing in the equipment shed with a catalogue in one hand and a muddy boot in the other. A sensor is not a toy: it costs real money, it should make your irrigation call sharper, and if you ever sell the farm the value should still be on the books. You want to feel the difference it makes in the field, not just read a bigger number in a shop.

## Goals

- **Know what you are buying:** each sensor card states its coverage, its price and the noise it removes, in the units the readings use.
- **See ownership:** bought sensors appear in a rack and stay owned across days and saves.
- **Feel the tightening:** the reading confidence band visibly narrows once the sensor is owned.
- **Change a real call:** irrigation advice that consumes the reading should shift, and the shift should be traceable to the sensor.
- **Protect the capital:** the sensor's value appears in the farm's net asset line instead of vanishing as an expense.
- **Avoid a cosmetic purchase:** if the sensor cannot change the advice, the game says so honestly instead of pretending.

## Where it appears

- **Guided Farm:** the Shop's equipment shelf, the irrigation advice row on the field card, the reading detail drawer and the balance sheet's "Sensor capital" line.
- **Manual:** the `buy_sensor` form with a sensor picker and an owned/available filter - brief.
- **AI cockpit:** the purchase call and the reading that followed it, with the noise multiplier before and after - brief.

## Core loop

1. **Notice** the sensor card in the shed: coverage, price, current noise band.
2. **Compare** two sensors on the shelf, or compare owning one with the default reading.
3. **Buy** in the action dialog, which shows the cash debit and the capital line.
4. **Read** the first tightened measurement on the field card.
5. **Act** on the irrigation advice, or deliberately wait and see.
6. **Check** the balance sheet at settlement: sensor capital still counted, advice changed.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Browse sensors | Shop > Equipment | - | Cards for available and owned sensors with coverage and price |
| Compare readings | Sensor card | Sensor | Default versus owned noise band, with units |
| Buy sensor | Sensor card > Buy | Sensor, cash | Confirms the debit and adds the sensor to the rack |
| View a reading | Field card | Reading | Opens the detail with source, confidence, age and noise band |
| Apply irrigation advice | Field card | Field, day | Queues the advised irrigation work order |
| Open the capital line | Balance sheet | - | Shows sensor value as an asset, not an expense |

- **Control specificity:** "Buy sensor" is a sensor picker whose options show coverage, price and the noise band now -> owned, with the quantity fixed at one; the field filter defaults to fields with no owned coverage.
- **Bounds, units, defaults:** the price is a display-only catalog value with a currency unit, the noise band is read-only with its unit and never an editable slider, and the dialog preselects the cheapest sensor covering the chosen field.
- **Picker over id:** sensors are chosen from the shelf card's name and coverage map and fields from their names, so no sensor id or field id is typed; an already-owned sensor is filtered out with its reason.

## Screens and panels

- **Sensor shelf:** available sensors as physical cards with a coverage map, a price tag and a "noise now -> noise owned" band.
- **Owned rack:** installed sensors with their field coverage and a small status light; an empty rack slot says what would fill it.
- **Reading detail drawer:** the value, its unit, the source sensor, the confidence band, the age and a plain "less noise means a narrower band, not a different truth".
- **Irrigation advice row:** the recommendation with a "based on sensor reading" tag and a before/after note when the sensor changed it.
- **Capital line:** "Sensor capital: $1,200" beside the other assets, with a tooltip explaining it counts toward net worth.
- **Empty state:** "No sensors owned. The shed has three models - buying one narrows the readings it covers."
- **Unavailable state:** "This sensor's effect on advice is not published. The reading is still shown with its band."

## Feedback and consequences

- **Before commitment:** the buy dialog shows the price, the cash after purchase, the capital line effect and the noise band expected - labeled as expected, not guaranteed.
- **After commitment:** a journal line "Bought soil-moisture sensor for field 2: $1,200, reading band narrowed", and the rack updates.
- **Warnings:** "This sensor overlaps one you already own" and "Cash after purchase would fall below the season reserve".
- **Never hide:** the price, the capital treatment, the age of a reading, or the fact that a band is an estimate.
- **In-dialog receipt:** the buy dialog keeps a receipt - sensor, field coverage, price, cash after and capital line before -> after - until dismissed, with a "View the rack" action.
- **The deal is visible before commitment:** the buy preview shows the price, cash after, the capital line effect and the expected band narrowing (labelled expected) in one block above Review.

## Progression and unlocks

- **New player:** the shed shows one basic sensor and the field card explains the reading band.
- **Early:** a second sensor type appears, so the player can compare coverage.
- **Mid:** overlapping coverage and the capital line make the purchase a real trade-off.
- **Later:** the rack shows the whole sensor portfolio beside the balance sheet.

## Failure and recovery

- "Not enough cash for this sensor." -> the dialog shows the shortfall and keeps the card open.
- "You already own a sensor covering this field." -> offers the owned sensor or a different field.
- "The sensor is installed, but this advice has not changed." -> an honest note, with the reading and its band still shown.
- "This reading is too old to trust." -> offers a fresh read or a scout visit.
- Every failed purchase leaves the cash and the rack untouched.

## Workers and automation

- Installing and checking a sensor is a short work order; the panel shows whether a hand is assigned and how many days it takes.
- A sensor reading can feed an automation suggestion, but the suggestion card names the sensor and stays skippable.
- Crew never buy equipment; the purchase is always the player's.

## Accessibility and comfort

- The noise band is drawn as a range with labelled ends, not a glow; screen readers get "value, low, high, unit".
- Owned versus available uses a text badge plus an icon, never colour alone.
- Money is tabular and grouped ("$1,200.00"); reading units are always shown and never mixed.
- Reduced motion: the band animates open or closed only when the setting allows; otherwise it snaps.
- The shelf and rack are keyboard navigable with focus visible on each card.
- A tooltip explains "noise multiplier" once as "how much the reading wobbles around the true value".
- Keyboard path: shop shelf -> sensor card -> Buy -> Review -> confirm, with focus returning to the sensor card; the owned rack is reachable by arrow keys.
- At 360 px the sensor card and buy dialog stack in one column with no horizontal overflow; Buy and Compare are 44 px targets; axe reports no serious or critical violations with the dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows a measurement can be uncertain and that equipment costs money.
- **Likely misconception:** "A better sensor shows the true value exactly." The drawer says the sensor narrows the wobble; it does not reveal the exact truth.
- **First success:** buying the cheapest sensor and seeing the irrigation band narrow on the field card.
- **Teaching order:** what a reading band is -> what a sensor covers -> what it costs -> how the band changes -> how advice follows -> how capital is counted.
- **Safe practice:** Practice mode with a sandbox balance; the player can buy, compare and undo without touching the real season.

## Usability risks

- **A purchase looks cosmetic because the advice did not move** - prevention: the advice row marks when it is using the sensor, and the drawer shows the band change; recovery: an honest "advice unchanged" note with a report option.
- **The sensor is treated as a pure expense** - prevention: the buy dialog previews the capital line; recovery: the balance sheet shows the sensor value with a link back to the rack.
- **An old reading is trusted as live** - prevention: age is on every reading and stale ones get a warning chip; recovery: one click requests a fresh read.
- **Trust risk: a narrow band is read as certainty** - prevention: the band always shows its width and the word "estimate"; recovery: the detail compares it with a scout reading.
- **A sensor is disabled for purchase with no reason** - prevention: an unaffordable or already-owned sensor stays on the shelf with the shortfall or "owned - covers field 2"; recovery: the dialog offers the owned sensor or a different field.
- **A missing noise value is read as zero noise** - prevention: an unpublished band shows "band not published", not 0 or a flat line; recovery: the drawer explains what is unknown and links to a scout reading.

## Emotional experience and pacing

- **Before:** frugal curiosity, the pleasure of a well-chosen tool.
- **During:** the weight of spending cash, then the small thrill of a tighter number.
- **After:** confidence if the advice changed, honest doubt if it did not.
- **Peak and ending:** the peak is the first irrigation call that visibly improves because of the sensor; the ending is a farm balance sheet where the tool still counts. Remove the feeling of having been sold a decorative gadget.

## Juice and feedback moments

- **Sensor installed** (level 2): the card clicks into the rack and the band contracts; reduced motion: final band; sound: one mechanical click, opt-in.
- **Tighter reading arrives** (level 2): the band narrows with the old width ghosted behind it; reduced motion: static comparison; sound: none.
- **First advice change** (level 3): the irrigation row flips with a small "sensor" tag; reduced motion: tag appears; sound: a soft confirmation chime, opt-in.

## Open questions

- How technical should the noise band be before it stops being fun for students?
- Should the capital line be visible during the purchase, or only at settlement?
- Do overlapping sensors need a visible coverage map, or is a list of fields enough?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every reading shows its source sensor, confidence band and age.
- [ ] An owned sensor's narrower band is visible on the field card and the rack.
- [ ] The purchase appears in the capital line at settlement, not as a pure loss.
- [ ] If the sensor does not change the advice, the game says so instead of implying it did.
- [ ] No sensor id, field id or raw tool name appears in the shop, rack or receipt; sensors are picked by name and coverage.
- [ ] The price is unit-labelled and the noise band is display-only; the buy preview shows price, cash after and capital effect before commitment.
- [ ] The receipt repeats the settled price and the capital line change, and the rack shows the sensor afterwards.
- [ ] An unaffordable or overlapping sensor is visible with its reason rather than silently missing.
- [ ] At 360 px the shelf and dialog have no horizontal overflow, targets are 44 px, and axe is clean with the dialog open.

## Core dependencies (out of scope)

- The noise multiplier, the sensor catalogue, the irrigation advice and the capital valuation are engine-owned; the UI displays them and never recomputes a reading.
- Whether a sensor's tightened reading reaches a forecast or an advice is an engine wiring question; the UI reports what changed and never simulates a change.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
