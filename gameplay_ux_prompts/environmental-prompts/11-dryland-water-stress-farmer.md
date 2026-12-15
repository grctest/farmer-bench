# Dryland-water-stress farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/11-dryland-water-stress-farmer.md`. Focus: the Guided Farm experience of farming without a rescue - stored moisture, stage-weighted ET deficits, and the dry spell you can see coming but cannot irrigate away.

## Player fantasy

You are the rainfed farmer, and you know the difference between a dry week and a dry stage. The sky gives nothing you can control, so you read what the soil holds, match the stand and the crop to the moisture you have, and watch the deficit build against the crop's demand. When flowering arrives dry you feel the weight of it - not because a bar turned red, but because you saw the Ky curve and you knew this stage was the one that could not afford to be thirsty.

## Goals

- **Read the balance:** soil water, recent rain, ET demand, and the forecast dry spell in one place.
- **See the deficit form:** dry spells accumulate a deficit against crop demand, day by day, not as one flat penalty.
- **Respect the stage:** the deficit converts to yield loss through a stage-weighted Ky factor, and the sensitive stage is visible.
- **Plan within the moisture:** planting date, stand size and crop choice are the levers, since irrigation is deliberately absent.
- **Settle honestly:** the water-stress factor flows into harvested bushels and revenue, and the recap explains the loss.
- **Learn the lesson:** the student can say why the same dry spell cost more at flowering than at emergence.

## Where it appears

- **Guided Farm:** the Field desk with a Drought tab - a soil water card, an ET demand card, a Deficit chart with the Ky stage bands, a Dry spell alert, and the harvest water-stress line; the Planting wizard with a moisture fit note; and the season recap's drought panel.
- **Manual:** field-status and climate forms plus planting work orders, with field pickers and soil water in mm.
- **AI cockpit:** the soil water, ET and planting calls the model made, the stress values returned, and any rejected call with its code.

## Core loop

1. **Notice** the soil water level and the forecast dry run, with the current stage marked.
2. **Choose** a planting date, a stand size, or a crop that fits the stored moisture.
3. **Confirm** the planting with the moisture fit and the stage risk in view.
4. **See** the deficit build through the dry spell and the Ky factor apply at the sensitive stage.
5. **Plan** the next season from the recap's stage-by-stage loss.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read soil water | Drought tab | Field | Stored water, recent rain, ET demand |
| Read the deficit | Drought chart | Field, stage | Accumulated deficit and the Ky weight for the stage |
| Read the dry spell | Weather strip | - | Forecast dry run with uncertainty, and its overlap with stages |
| Plant | Planting wizard | Field, crop, date, stand | Work order; moisture fit shown; no irrigation offered |
| Inspect the stress factor | Harvest card | Field | Water-stress yield factor and its stage attribution |
| Review the drought panel | Season recap | - | Deficit by stage, yield loss, and the dry spell timeline |

- **Planting wizard controls:** the stand is a bounded number (plants/ac, min-max-step, default = the crop's recommended), the date is a picker that shows the moisture-fit verdict per date, and the preview names the early demand and the stages a forecast dry run would overlap.

## Screens and panels

- **Soil water card:** a band from wilting point to field capacity with the current level, the recent rain, and the ET demand arrow for the day.
- **Deficit chart:** cumulative deficit as a line, the Ky weight as a shaded band behind each stage, and the stage marker; the sensitive stage is named ("flowering: high sensitivity").
- **Dry spell alert:** the forecast run length with its uncertainty state, the stages it would overlap, and a plain "this would hit flowering" sentence.
- **Planting moisture fit:** a three-word verdict (good, marginal, poor) with the stored water and the crop's early demand that produced it.
- **Harvest water-stress line:** the settled factor, the bushels it removed, and the stages that caused it.
- **No-irrigation note:** "This scenario is rainfed: irrigation is not available." - stated once, plainly, never as a disabled tease.
- **Empty state:** "No stress events yet. A dry run during a sensitive stage is what to watch." with a link to the stage chart.

## Feedback and consequences

- **Before commitment:** the planting preview names the moisture fit, the expected early demand and the stage risk; no cost is hidden.
- **After commitment:** a journal line such as "Dry run day 9 at flowering: deficit 31 mm, Ky 1.1. Water-stress factor 0.84." and the deficit chart updating.
- **Warnings:** a dry run overlapping a sensitive stage, stored water below the planting threshold, and a deficit that has already cut the factor - each with the field, the mm and the stage.
- **Never hide:** the stage attribution, the fact that the forecast is uncertain, or that irrigation is not an option in this scenario.

- **In-dialog receipt:** the planting receipt keeps the moisture-fit verdict, the stored water it used, the early demand and the stage the crop will reach in a dry run - the same lines the preview showed - with the no-irrigation note repeated once.

## Progression and unlocks

- **New player:** one field, the soil water card and a single planting choice; the Ky bands appear at the first stress event.
- **Mid game:** the deficit chart and the dry spell alert unlock after the first sensitive-stage dry run.
- **Later:** multi-field moisture comparison and the recap's stage panel appear once two crops have been harvested.

## Failure and recovery

- "Planting is not advised: stored water is below the crop's early demand." -> the wizard offers a later date or a shorter-season crop, and still lets the player plant with the risk stated.
- "No irrigation is available in this scenario." -> the note explains the rainfed lens and points to the planting levers.
- "Stage Ky is unavailable for this crop." -> the chart keeps the deficit line and says the weight is not published.
- "The forecast dry run is uncertain." -> the alert shows the range or an unavailable state, never a confident day count.

## Workers and automation

- Planting and tillage are work orders: the crew panel shows the machine, the operator and the phase.
- The queue flags a planting whose window would land in a forecast dry run, and the player can move it without losing the field's place.

## Accessibility and comfort

- Keyboard path: Field desk -> Drought tab -> chart -> planting wizard -> confirm.
- The Ky bands use labels and hatching as well as shade; the sensitive stage is named in text.
- Soil water and deficit use mm; yield loss names bushels and percent; the stress factor is shown as a decimal and a percent.
- Reduced motion: the deficit line appears in full; the dry spell alert has no pulsing.
- Plain copy: "ET demand" is explained as "water the crop and soil want to lose to the air", and "Ky" as "how much a dry stage costs this crop".

- At 360 px the deficit chart keeps its stage labels as a vertical list under the line and the Ky bands as text rows; wizard controls are 44 px targets.
- Axe clean with the planting wizard open; the "no irrigation" note is announced in the dialog's description, and the sensitive stage is text ("flowering: high sensitivity"), not only band shading.

## Player mental model and learnability

- **Prerequisites:** the student knows crops need water and that some stages are more fragile than others.
- **Likely misconception:** that all dry days are equal. The Ky bands show the same deficit costing more at flowering than at emergence, and the recap replays it.
- **First success:** planting into a good moisture fit and reaching a sensitive stage with water still in the bank.
- **Teaching order:** soil water -> ET demand -> deficit -> stage weight -> planting fit -> harvest attribution -> recap.
- **Safe practice:** Practice mode with a fixed seed; a planting decision can be previewed and compared across dates before confirming.

## Usability risks

- **The forecast dry run is read as certain** - prevention: every run shows its uncertainty state; recovery: the alert compares forecast with the realized run.
- **Yield loss is blamed on the last hot day** - prevention: the harvest line names the stages and the deficit that caused it; recovery: the recap timeline shows each stage.
- **The player hunts for an irrigation rescue that does not exist** - prevention: the no-irrigation note is stated once and the planting levers are prominent; recovery: the note links to the drought tab.
- **Trust risk:** the stress factor can look precise - prevention: it is labelled an engine estimate with its stage inputs; unavailable Ky is stated.

- **A missing Ky value read as no sensitivity** - prevention: "sensitivity not published for this stage" on the band; recovery: the harvest line names only the stages it published.
- **An irrigation rescue implied by a disabled control** - prevention: no irrigation control is shown at all, just the one-sentence rainfed note; recovery: the note points to the planting levers.

## Emotional experience and pacing

- **Before:** resolve - this is a gamble with the sky, but a reasoned one.
- **During:** a slow-building tension as the dry run lengthens toward a sensitive stage.
- **After:** either relief when the rain arrives in time, or the honest grief of a lost stage with a clear cause.
- **Peak and ending:** the peak is the sensitive-stage forecast showing rain or none; the ending is the harvest attribution. Remove helplessness: the player always has a lever, even if it is only the next planting.

## Juice and feedback moments

- **Dry run enters a sensitive stage** (level 2): the Ky band brightens under the deficit line and the stage marker moves; reduced motion: static band and marker; sound: one dry wind note, opt-in.
- **Rain breaks the run** (level 2): the soil water band rises and the deficit line bends down; reduced motion: final band; sound: a soft rain burst, opt-in.
- **Harvest stress line** (level 3): the factor settles and the bushel loss counts down to the final number; reduced motion: final numbers; sound: none.

## Open questions

- Should the Ky weight be shown as a multiplier, a percent, or a plain sensitivity word?
- Does the planting moisture fit teach better as three words or as a small band with the threshold marked?
- How early should the sensitive-stage warning appear without making the season feel scripted?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Soil water, recent rain, ET demand and the dry spell outlook are visible together.
- [ ] The daily balance updates from infiltration, ET and drainage rather than a fixed moisture.
- [ ] The deficit is weighted by stage and the sensitive stage is named.
- [ ] Irrigation is absent and stated as unavailable, never implied as a rescue.
- [ ] The water-stress factor flows into the harvest settlement and the recap explains it.
- [ ] Every forecast dry run shows uncertainty, and any unpublished Ky value shows an unavailable state.

- [ ] No raw tool name, JSON or field id appears on the Drought tab or planting wizard; fields and crops are named.
- [ ] Soil water, deficit and rain are mm, the stress factor is decimal and percent, and the stand is bounded and defaulted.
- [ ] The planting preview shows moisture fit, early demand and stage risk before Confirm, and the receipt keeps them.
- [ ] No irrigation control is shown or implied; the note appears once, plainly.
- [ ] A test names the behaviour: the same deficit at flowering costs more than at emergence and the harvest line attributes it to the stage.

## Core dependencies (out of scope)

- The soil water balance, evapotranspiration, crop coefficient and stage-weighted Ky factors are engine systems; the UI displays their values.
- Yield settlement from the water-stress factor remains engine authority.
- The irrigated flag and the default seed's dormancy are engine concerns; this prompt neither promises nor designs around them.
