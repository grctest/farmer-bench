# Soil-texture water physics farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/07-soil-texture-water-physics-farmer.md`. Focus: the Guided Farm experience of reading each field's texture as a water sponge - how fast rain enters, how much it holds, and when stress begins.

## Player fantasy

You run your hand through the soil and you know what it is: sand that drinks fast and forgets, clay that takes an hour to absorb a shower and then holds it for weeks. You want the field card to show that character as a real water budget - a fill band between wilting and field capacity, an infiltration rate, and the moment the crop starts to feel the deficit - so you irrigate the sand and wait on the clay, instead of treating every field the same.

## Goals

- **Read the texture:** each field's texture and the water properties it implies - field capacity, wilting point, infiltration, conductivity.
- **Watch rain enter:** a rain event splits into what infiltrated and what ran off, at the texture's rate.
- **See the band:** available water between wilting point and field capacity, with the stress onset line marked.
- **Time the decisions:** texture changes the work window and the irrigation need, and the player can act on both.
- **Settle the yield:** the texture and class effect flows into the harvested result, and the recap explains it.
- **Learn the difference:** the student can predict which of two fields needs water first after the same rain.

## Where it appears

- **Guided Farm:** the Field desk with a Soil water tab - a texture card, a water band gauge, an Infiltration event card, a Stress onset card, and an irrigation suggestion chip; the Water desk irrigation planner; and the season recap's water balance panel.
- **Manual:** field-status and soil-report forms plus irrigation work orders, with field pickers and texture shown as a named class.
- **AI cockpit:** the soil, water and irrigation calls the model made, the values returned, and any rejected call with its code.

## Core loop

1. **Notice** the water band: current available water, the stress line, and the texture's rate.
2. **Choose** to irrigate, wait for rain, or work the field while it is trafficable.
3. **Confirm** the irrigation or work order with the volume, the cost and the expected band change.
4. **See** the rain split into infiltration and runoff, and the band rise or fall.
5. **Plan** the next pass from the stress trajectory and the recap's water balance.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read texture properties | Soil water tab | Field | Texture, field capacity, wilting point, infiltration, conductivity |
| Read the water band | Soil water tab | Field | Available water, stress onset line, trend |
| Inspect a rain event | Infiltration card | Rain day | Infiltrated mm, runoff mm, and the texture rate that split them |
| Irrigate | Water desk > Irrigation | Field, volume, date | Work order; band rises; cost previewed |
| Check trafficability | Field card | Field | Workable or blocked with the moisture reason |
| Review the water balance | Season recap | - | Rain in, irrigation in, ET out, drainage out, yield link |

- **Irrigation planner controls:** field is a picker row; volume is a bounded number in mm, capped by the water right and the band gap, defaulting to a refill toward field capacity; the date defaults to today only when the field is trafficable, and the preview names mm, cost, right left and the expected band change as an estimate.

## Screens and panels

- **Texture card:** the texture name with a sand-silt-clay ribbon, and four property rows - field capacity, wilting point, infiltration, conductivity - each with its unit and a one-line meaning.
- **Water band gauge:** a vertical band from wilting point to field capacity with the current level, the stress onset line, and a "refill point" suggestion; the gauge is the field's main water readout.
- **Infiltration card:** a stacked bar - rain mm split into infiltrated and runoff - plus the sentence "Clay loam took 6 mm/h; 14 mm ran off."
- **Stress onset card:** the day the band crossed the stress line, the crop stage, and the estimated yield effect with its uncertainty label.
- **Irrigation planner:** field rows with band, need in mm, water right remaining, and the cost per pass; the chosen row expands into a preview.
- **Empty state:** "No water events yet. Rain and irrigation will fill the band." with a link to the field.

## Feedback and consequences

- **Before commitment:** the irrigation preview names the mm, the cost, the right consumed and the expected band - as an estimate with a range where the engine has one.
- **After commitment:** a journal line such as "Irrigated Home 18 mm. Band 32% -> 71%. Right 120 mm left." and the gauge updating.
- **Warnings:** stress line crossed, runoff above half the rain, and a field too wet to work - each with the field, the number and the texture reason.
- **Never hide:** the runoff share, the stress onset day, or the fact that a band projection is an estimate.

- **In-dialog receipt:** the irrigation confirmation ends with the mm applied, cost, right remaining, band before -> after - labelled an estimate - and the trafficability it leaves, the same numbers the planner previewed.

## Progression and unlocks

- **New player:** one field, the texture card and the water band.
- **Mid game:** the infiltration split and the irrigation planner unlock when the player first irrigates.
- **Later:** multi-field comparison and the recap's balance appear once the farm has two textures.

## Failure and recovery

- "This field is at field capacity: irrigation would run off." -> the planner shows the bypass and suggests waiting.
- "The water right is exhausted for this phase." -> the planner shows the remaining volume and the next phase.
- "Conductivity is unavailable for this texture." -> the row says so and keeps the other properties.
- "The field is too wet to work." -> the trafficability strip names the moisture and the next dry estimate.

## Workers and automation

- Irrigation passes are work orders: the crew panel shows the pivot or ditch, the operator and the phase, and the planner links each order to its right.
- A soil-moisture check can be queued as a field task; the tab shows the result when it lands.

## Accessibility and comfort

- Keyboard path: Field desk -> Soil water tab -> texture row -> band -> irrigation planner -> confirm.
- The band uses a fill plus a labelled scale, and the stress line is a dashed marker with the word "stress", not a colour alone.
- Water figures use mm; rates use mm/h; the texture name is always spelled out beside the ribbon.
- Reduced motion: the gauge snaps to final values; the rain split animates once and can be skipped.
- Plain copy: "field capacity" is explained as "full sponge", "wilting point" as "the crop can no longer drink", and "conductivity" as "how fast water moves down".

- At 360 px each texture property row wraps under its name and the band gauge keeps its labelled scale; the planner's rows expand in place and its steppers are 44 px targets.
- Axe clean with the planner open; the stress line's accessible name is "stress onset at 35 percent", matching the visible marker text, and runoff is named in words next to its colour.

## Player mental model and learnability

- **Prerequisites:** the student knows plants take water from soil and that soils differ.
- **Likely misconception:** that all soil holds water the same way, or that a heavy rain refills every field equally. The infiltration card shows the same storm splitting differently on two textures.
- **First success:** predicting which of two fields crosses the stress line first, then seeing the gauge confirm it.
- **Teaching order:** texture name -> field capacity and wilting point -> the band -> infiltration and runoff -> conductivity -> stress -> irrigation timing.
- **Safe practice:** Practice mode; irrigation is previewed, and the first season's right is generous.

## Usability risks

- **Texture is treated as a label, not a mechanism** - prevention: each texture row shows its value and its consequence in the same card; recovery: the infiltration card ties the mechanism back to a storm.
- **The stress line is missed** - prevention: the band marks it and the card posts the crossing day; recovery: the recap shows the yield effect with its attribution.
- **Runoff is mistaken for infiltration** - prevention: the split bar separates them with labels and mm; recovery: the field history keeps each rain event.
- **Trust risk:** the band and the yield projection can look exact - prevention: both carry estimate labels and the inputs they use; unavailable properties are stated.

- **A missing conductivity read as perfect drainage** - prevention: the row says "conductivity not published for this texture" and keeps the other properties; recovery: the infiltration card's measured split is the fallback.
- **The post-irrigation band dressed as settled** - prevention: the projected band carries an "estimate" tag and its inputs; recovery: the gauge settles on the real value at the next day tick.

## Emotional experience and pacing

- **Before:** curiosity about what the soil is made of.
- **During:** a quiet, satisfying reasoning loop - read the band, choose the field, set the pass.
- **After:** either relief when the band refills, or a useful sting when the stress line was crossed.
- **Peak and ending:** the peak is the first correct irrigation decision on a droughty texture; the ending is the recap's balance. Remove the sense that water is magic: every mm has a path.

## Juice and feedback moments

- **Rain splits across textures** (level 2): the stacked bar fills infiltration first, then runoff, and the rate label ticks up; reduced motion: final bar; sound: a soft rain patter, opt-in.
- **Irrigation pass starts** (level 1): the pivot ring shows the planned mm and the right meter decrements; reduced motion: static ring; sound: none.
- **Stress line crossed** (level 2): the gauge marker pulses once and the card posts with the stage; reduced motion: static marker and card; sound: one low note, opt-in.

## Open questions

- Should the band be the primary number, or should available water in mm lead?
- How much texture chemistry is useful before the card becomes a soil-science lecture?
- Does the stress line teach better as a hard line or a shaded zone of rising risk?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each field shows its texture and the water properties derived from it.
- [ ] A rain event shows infiltrated and runoff mm at the texture's rate.
- [ ] The water band marks the stress onset line and the crossing day is attributed.
- [ ] Irrigation previews volume, cost, right and the expected band change.
- [ ] The texture's yield effect is reconciled at harvest, not only described.
- [ ] Any property, band or rate the engine does not publish shows an honest unavailable state.

- [ ] No raw tool name, JSON or field id appears on the texture card or irrigation planner; fields are named with their texture.
- [ ] Every water figure is mm or mm/h with a unit, the volume is bounded by the water right, and the default refills toward field capacity.
- [ ] The planner previews mm, cost, right and band before Confirm, and the receipt repeats them after.
- [ ] The stress line is text plus marker, and an unpublished property says so instead of showing zero.
- [ ] A test names the behaviour: the same storm splits differently on two textures and the band follows infiltration, not rainfall.

## Core dependencies (out of scope)

- Texture-derived field capacity, wilting point, infiltration and hydraulic conductivity are engine soil physics; the UI displays them.
- Water stress and its yield response, and the soil-class yield multiplier, remain engine authority.
- Irrigation rights and allocation are engine systems; the UI shows what remains.
- Harvest settlement remains engine authority.
