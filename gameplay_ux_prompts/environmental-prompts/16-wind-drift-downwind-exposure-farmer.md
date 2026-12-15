# Wind-drift downwind exposure farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/16-wind-drift-downwind-exposure-farmer.md`. Focus: the Guided Farm experience of reading continuous wind, seeing spray deposition split between your field and a downwind neighbour, and living with the complaint that follows a bad hour.

## Player fantasy

You are the person on the sprayer who reads the wind instead of the calendar. The neighbour's house is downwind, the tank is full, and the only question that matters is whether this hour puts product on your field or on their porch - so you want the answer in miles per hour, metres and a plume that bends before you commit.

## Goals

- **Read the wind continuously** - speed in mph, direction, and the trend - not a single "windy" badge.
- **Watch the setback move:** the no-spray distance around a neighbour grows with wind speed and swings with direction, drawn on the field map.
- **Understand deposition:** how much of the tank reaches the target field versus drifting off-target, as a labeled estimate.
- **Decide with the risk:** hold or proceed on a spray order using the computed drift risk, not a binary gate.
- **Feel the neighbour consequence:** downwind distance and direction drive exposure and complaint risk, and a complaint changes community standing.
- **See the feedback loop:** standing changes what later operations cost or allow, and the UI shows the settled change rather than implying one.
- **Learn the trade:** the season recap compares spraying into a rising wind with waiting an hour.

## Where it appears

- **Guided Farm:** the Spray desk and the field card's wind block - a wind compass with mph and direction, the setback ring over the neighbour map, a deposition bar split into target and off-target, the neighbour exposure card, the complaint inbox and the standing ledger. The spray preview dialog is the centre of the experience.
- **Manual:** `get_field_status` and `get_climate` forms with a field picker; wind, setback, deposition and complaint risk read as fields, not free text.
- **AI cockpit:** the spray drift decision call, its inputs, the computed risk, and the resulting deposition or complaint delta.

## Core loop

1. **Notice** the wind compass and the forecast band: direction, mph, and whether the wind is veering.
2. **Choose** a field and an hour - or choose to hold - with the neighbour's position visible on the map.
3. **Confirm** the spray after a preview that shows setback, target/off-target deposition and complaint risk, each labeled as estimate or settled.
4. **See** the spray settle: product on target, the off-target amount, any complaint, and the standing change.
5. **Plan** the next pass around the wind, with a queue chip for the next acceptable window.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the wind | Field card wind block | Field | Direction, mph, trend and neighbour bearing |
| Check the setback | Setback ring on the map | Field, neighbour | A distance ring that scales with wind and direction |
| Preview deposition | Spray desk > Preview | Field, product, wind snapshot | Target/off-target split, labeled estimate |
| Spray or hold | Spray desk | Field, product, window | Dispatch at the shown risk, or hold the order |
| Read neighbour exposure | Neighbour card | Neighbour | Downwind distance, direction and complaint risk |
| Review a complaint | Complaint inbox | Complaint | Cause, field, standing delta and the receipt |
| Compare the season | Season recap | - | Wind-smart passes against drifting ones |

- Spray preview controls: field and product are pickers (`North 40 · 40 ac`, product with label rate and tolerance), the wind snapshot is a read-only row with its mph, direction and age, and the tank quantity is a bounded stepper with its unit; the neighbour is shown by name and bearing, never an id.

## Screens and panels

- **Wind compass:** an arrow with "from SW, 12 mph" in text, a gust band and a small trend sparkline; the arrow is an icon, never the only channel.
- **Setback ring:** drawn around each downwind neighbour on the field map, with the distance in metres and a caption that it grows with wind speed and swings with direction.
- **Deposition bar:** one bar split into "on target" and "off target" with both numbers, the wind snapshot that produced them, and an "estimate" tag.
- **Neighbour exposure card:** each neighbour with bearing, distance, exposure band and complaint risk, plus what a complaint would change in standing.
- **Complaint inbox:** one card per complaint with the field, the wind at the time, the off-target estimate and the standing delta.
- **Standing ledger:** current standing, recent changes, and the operations they affect, in plain language.
- **Empty state:** "No drift complaints this season. Wind is the risk to watch: the plume shows where the spray would go before you confirm."

## Feedback and consequences

- **Before commitment:** wind direction and mph, the setback ring, the target/off-target split, complaint risk and the standing consequence - all before Confirm becomes live.
- **After commitment:** a journal line naming field, product, wind and off-target amount; the complaint card if one is filed; the standing delta.
- **Warnings:** wind rising through the tolerance, direction swinging toward a neighbour, setback overlapping a neighbour, complaint risk near the tolerance.
- **Never hide:** that deposition is an estimate, the age of the wind reading, or the cost of holding (a missed window, a later pass).

- **In-dialog receipt:** a spray ends on a receipt inside the dialog - the settled target and off-target split, any complaint and the standing delta - with "Spray another field" and "Done"; the receipt, not the preview, is the truth the player reads.

## Progression and unlocks

- **New player:** one field, one neighbour far downwind, steady wind - learn the compass and the ring.
- **Mid game:** a close neighbour and a shifting wind; the deposition split and complaint risk become the decision.
- **Later:** several neighbours, a standing history, and a season recap that prices a complaint against a delayed spray.

## Failure and recovery

- "Wind is above the spray tolerance for this product. The forecast band shows the next calmer window." -> Hold and queue.
- "The wind shifted after you confirmed. The settled deposition is on the receipt." -> The receipt, not the preview, is the truth.
- "A neighbour complaint was filed: standing fell by the shown amount." -> Open the complaint card for the field, the wind and the next step.
- "The engine has not published a deposition figure for this pass." -> Show "Deposition unavailable" with the reason, never a made-up number.

## Workers and automation

- A spray is a work order: machine, operator and product shown; the queue chip says what it waits on - a wind window or field fit.
- An automation rule can hold sprays above a drift tolerance; when it pauses an order it names the tolerance, the current wind and the next acceptable window.
- The crew panel never lets a spray silently take a busy operator.

## Accessibility and comfort

- Keyboard path: field -> wind block -> preview -> confirm, with focus trapped in the preview dialog and restored on close.
- Direction is text plus arrow ("from SW"), never the arrow alone; target and off-target use pattern as well as color.
- Numbers carry units (mph, metres, %) and tabular figures; estimates carry an "estimate" tag and a different weight.
- Reduced motion: the plume and compass snap to the current reading with a short highlight.
- Plain copy: "setback", "deposition" and "off-target" are explained on first use.

- The spray preview at 360 px stacks the deposition bar, the setback caption and the deal block above a sticky footer with no horizontal overflow, and every picker row is at least 44 px tall.
- Axe serious/critical clean with the preview open; Escape closes it back to the field card with focus restored, and the compass's accessible name is the text reading ("from SW, 12 mph"), never the arrow alone.

## Player mental model and learnability

- **Prerequisites:** Spray droplets travel with the wind, and the neighbour downwind is the one at risk.
- **Likely misconception:** "Low wind means no drift." Direction and distance matter as much as speed - a light wind pointed at a neighbour still carries product. The preview shows the split so the assumption breaks with a number.
- **First success:** choosing a window where the plume stays on the field and the neighbour card drops to low risk.
- **Teaching order:** wind compass -> setback ring -> deposition split -> neighbour exposure -> complaint -> standing.
- **Safe practice:** practice mode with the first neighbour far away and the wind steady; the first real complaint is previewed as a "what if".

## Usability risks

- **The arrow is read as "wind goes this way"** - prevention: the caption says "from SW" and the plume is drawn from the field toward the neighbour; recovery: the neighbour card repeats the bearing in words.
- **One wind reading is trusted for the whole pass** - prevention: show the reading's age and trend; recovery: the receipt shows the wind actually used.
- **The deposition estimate is read as settled** - prevention: estimate styling, the wind snapshot and a "may differ at settlement" note; recovery: the receipt reconciles it.
- **A complaint looks arbitrary** - prevention: the complaint card replays wind, direction, distance and off-target amount; recovery: standing history shows the cause and the path back.

- **A stale wind reading trusted as current** - prevention: the reading shows its age and greys past a threshold, and Confirm names the age it uses; recovery: the receipt reports the wind actually used.
- **A deposition value missing and read as zero off-target** - prevention: "Deposition unavailable" with the reason, never a 0% off-target slice; recovery: the spray can be held without penalty until a figure publishes.

## Emotional experience and pacing

- **Before:** focused optimism - the tank is full and the forecast has a gap.
- **During:** a held breath as the wind veers; the preview numbers are the tension.
- **After:** either the clean satisfaction of a plume that stayed home, or the sting of a complaint with a clear cause.
- **Peak and ending:** the peak is the deposition bar settling with the neighbour still green; the ending is the standing ledger at season close. Remove guilt without explanation - every consequence names its cause.

## Juice and feedback moments

- **Wind compass settles on a reading** (level 1): the needle eases to the value while the mph counts to the final number; reduced motion: final needle and number; sound: none.
- **Deposition plume preview** (level 2): the plume bends toward the neighbour and the off-target slice grows with a soft color shift; reduced motion: static split bar; sound: a faint wind bed, opt-in.
- **A complaint is filed** (level 2): the complaint card lands in the inbox with the standing delta counting down; reduced motion: final delta; sound: one low note, opt-in.

## Open questions

- Is continuous wind wobble teachable, or does it make the spray decision feel random?
- Should neighbour complaint risk read as a band or as a single labeled number?
- How much standing detail stays legible before the community system becomes a second spreadsheet?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Wind speed in mph and direction are visible before a spray is confirmed.
- [ ] The setback ring scales with wind and follows direction on the map.
- [ ] The spray preview splits target and off-target deposition and labels it as an estimate.
- [ ] Neighbour exposure and complaint risk are shown before spraying, and a complaint's standing delta is shown after.
- [ ] Holding a spray is presented as a legitimate choice with its own cost.

- [ ] A spray ends in an in-dialog receipt with the settled target and off-target split, any complaint and the standing delta, and "Spray another field".
- [ ] The preview shows the wind reading's age and the deal (setback, split, complaint risk, standing) before Confirm is live, with field and product as pickers.
- [ ] A stale wind reading is visibly aged and Confirm names the reading it will use.
- [ ] A missing deposition figure reads "unavailable" with its reason, never 0% off-target.
- [ ] The preview at 360 px has no horizontal overflow, is axe serious/critical clean, and Escape closes it with focus restored to the field card.
- [ ] A test names the behaviour: the receipt reconciles the preview estimate with the settled deposition.

## Core dependencies (out of scope)

- Continuous drift setback, deposition and complaint risk are engine models; the UI displays their values and never recomputes them.
- Community standing settlement after a complaint is engine-owned; the UI attributes and explains it.
- Where label and settlement authorities disagree, the receipt shows the settled value; the UI never invents a number.
- Any value the engine does not publish keeps an honest unavailable state with a reason.
