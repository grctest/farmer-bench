# Hay windrow weather farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/56-hay-windrow-weather-farmer.md`. Focus: the Guided Farm curing window - cutting hay, watching windrow moisture fall under rain, humidity and heat, and baling before the rain or the rot.

## Player fantasy

You cut hay and then live with the sky for three days. The windrow is drying in the sun, a shower is in the forecast, and the bale decision is yours: bale a little damp and risk a hot bale in the barn, or wait one more day and risk the rain. You want to read moisture, rain risk and storage honestly, and feel the weight of the choice.

## Goals

- **See the curing state:** windrow moisture, the drying trend, the rain risk and the feed budget before a cut.
- **Cut with real weather:** the cut's moisture comes from seeded weather, not a quality label the player declares.
- **Let the night work:** the Night pass dries windrows on the forage stream and charges spoilage independently.
- **Bale safely:** the bale action refuses wet hay, respects storage capacity, records provenance and mints an ordinary hay lot.
- **Cap the danger:** wet-bale combustion is bounded and attributed instead of being a silent loss.
- **See the outcome:** a fixed-seed year shows a real feed, cash or loss delta.
- **Learn the cost of wet hay:** the season recap compares early, on-time and late bales.

## Where it appears

- **Guided Farm:** the Forage desk - a windrow card with moisture and trend, the weather strip, the bale dialog, the hay storage card and the combustion alert. The windrow card and bale dialog carry the depth.
- **Manual:** the forage tool group and forms; crop, windrow and storage lot are pickers, and moisture is a read-only field.
- **AI cockpit:** the cut and bale calls, the moisture inputs they used and the lot or loss delta they produced.

## Core loop

1. **Notice** the windrow moisture, the drying trend and the rain band before choosing a cut or a bale.
2. **Choose** to cut, wait for the cure, or bale now with the moisture in view.
3. **Confirm** the bale after a preview of moisture against the safe threshold, storage lot and expected loss if refused.
4. **See** the lot minted with provenance and moisture, or the refusal with its reason and the next check.
5. **Plan** storage and feed: which lot to open, which to sell, and what the next cut window looks like.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read windrows | Forage desk | Field | Moisture, drying trend and rain risk |
| Cut | Windrow card | Field, crop | A windrow with weather-derived starting moisture |
| Check the cure | Windrow card | - | Moisture now and the estimated dry-down |
| Bale | Bale dialog | Windrow, storage lot | A hay lot, or a refusal for moisture or capacity |
| Store or open a lot | Storage card | Lot | Feed budget and spoilage change |
| Read combustion risk | Storage card | Lot | Risk band and the cap on loss |
| Review the season | Season recap | - | Feed, cash and loss by bale timing |
| Confirm a bale | Bale dialog > Review | Windrow picker, storage-lot picker (free capacity), acknowledgement | Mints the lot with provenance, or refuses wet hay with the threshold |

- Bale controls: the windrow and the storage lot are pickers showing moisture and free capacity, the moisture is read-only with its unit and reading age, and the lot defaults to the first lot with room.

## Screens and panels

- **Windrow card:** moisture with a threshold line, a drying trend arrow with text, rain risk as a band and the age of the reading.
- **Cut preview:** the weather-derived starting moisture, the field and the crop, and what a cut commits.
- **Bale dialog:** moisture against the safe threshold, the storage lot and its free capacity, the provenance that will be recorded, and the expected loss if the bale is refused.
- **Hay storage:** lots with moisture, quantity, spoilage and combustion risk; the feed budget sits beside them.
- **Combustion alert:** the lot, the moisture that caused it, the capped loss and what remains.
- **Empty state:** "No hay in storage. The first cut window is on the weather strip - check the drying trend before you cut."

## Feedback and consequences

- **Before commitment:** the weather-derived moisture, the safe threshold, the storage capacity and the expected loss - each labeled as estimate or settled.
- **After commitment:** the lot with provenance and moisture; nightly spoilage lines; a combustion event with its capped loss.
- **Warnings:** rain during curing, moisture near the bale threshold, storage nearly full, a lot heating.
- **Never hide:** that moisture is derived from weather and changes overnight, that storage has a capacity, or that combustion loss is capped.
- **In-dialog receipt:** a bale ends with a receipt in the dialog - lot, moisture, provenance stamp and storage slot - or a refusal stage with the threshold and the next check; the hay storage card updates behind it.
- **Deal visible before commitment:** Review shows moisture against the safe threshold, free capacity and the expected loss if refused, each labelled estimate or settled.

## Progression and unlocks

- **New player:** one windrow and one dry day; the threshold line teaches when to bale.
- **Mid game:** a rain shower during curing and a storage decision; the refusal for wet hay is the lesson.
- **Later:** several windrows, a full barn and a wet-bale combustion event to remember.

## Failure and recovery

- "Too wet to bale: this windrow is above the safe moisture threshold. It will keep curing tonight." -> Wait and check the trend.
- "Storage is full. Free a lot or sell the oldest hay before baling." -> Open the storage card.
- "This lot already has a moisture record. A label cannot be overwritten." -> Provenance is fixed; no forged label.
- "No drying forecast is available for this windrow." -> Show "Dry-down unavailable" with the reason, never a guessed number.

## Workers and automation

- Cutting and baling are work orders with a machine, an operator and a shift; the queue shows what waits on weather.
- The Night cure runs without the player: the morning card shows the moisture change and any spoilage charge.
- A baling crew never silently takes an operator committed to harvest.

## Accessibility and comfort

- Keyboard path: windrow card -> bale dialog -> storage lot -> confirm, with focus restored to the windrow.
- Moisture is a number with a unit and a threshold line, never a color band alone; the drying trend has an arrow and words.
- Combustion risk is icon, text and number; the storage list works without the barn illustration.
- Reduced motion: the moisture value steps to its new number instead of animating a gauge.
- Plain copy: "curing", "windrow", "provenance" and "combustion" are explained on first use.
- At 360 px the bale dialog stacks the moisture line, threshold and capacity above a sticky footer with no horizontal overflow; its controls are 44 px.
- Axe reports no serious or critical violations with the bale dialog open; the moisture value's name includes its unit and the threshold, matching the visible text.

## Player mental model and learnability

- **Prerequisites:** Hay must dry before baling, and wet hay heats in storage.
- **Likely misconception:** "Hay that looks dry is safe," or "rain only matters at cutting." The windrow card shows moisture as a number and the storage card shows what a damp lot does overnight.
- **First success:** baling at the right moisture and seeing a clean lot with provenance in the barn.
- **Teaching order:** cut -> cure -> moisture -> bale -> storage -> spoilage or combustion.
- **Safe practice:** a small practice windrow with a dry forecast and a generous storage lot.

## Usability risks

- **One moisture reading is trusted for the whole day** - prevention: the card shows the reading's age and the trend; recovery: the bale dialog re-reads the current value.
- **Wet hay is baled to save time** - prevention: the refusal states the threshold and the expected loss; recovery: the windrow keeps curing.
- **Storage overflow is discovered at bale time** - prevention: free capacity is on the bale dialog; recovery: free a lot or sell.
- **A lot's moisture label is assumed editable** - prevention: provenance is shown as recorded at bale time; recovery: the receipt is the truth.
- **The bale button is enabled for hay just over the threshold** - prevention: it reads "Bale - will be refused" with the threshold gap; recovery: the wait-for-cure option and the trend.
- **Free capacity is read as total capacity** - prevention: the dialog labels "free 120 of 400 bales" next to the lot; recovery: the storage card lists lots with quantities.

## Emotional experience and pacing

- **Before:** opportunity - the grass is ready and the forecast has a gap.
- **During:** sky-watching tension as the moisture falls slowly and the rain band moves.
- **After:** satisfaction from a barn of good hay, or the sting of a hot bale with a clear cause.
- **Peak and ending:** the peak is baling just before the rain; the ending is the winter feed budget. Remove spreadsheet fatigue - the numbers are few and each one decides something.

## Juice and feedback moments

- **Overnight cure** (level 1): the moisture value falls with a short tick and the trend updates; reduced motion: final number; sound: none.
- **A bale is minted** (level 2): the lot appears in storage with its provenance stamp and moisture; reduced motion: static lot; sound: one soft bale drop, opt-in.
- **Combustion alert** (level 2): the lot card heats with an amber warning and the capped loss; reduced motion: static card; sound: one low warning note, opt-in.

## Open questions

- How many windrows can a player track before the forage desk becomes a list?
- Should spoilage be visible before a lot is opened, or discovered on use?
- How harsh should a wet-bale combustion be for a first-time student?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Windrow moisture and its trend are visible before cutting and baling.
- [ ] The bale action refuses wet hay with a plain reason.
- [ ] Storage capacity and lot provenance are shown in the bale dialog.
- [ ] Spoilage and combustion are attributed to a lot and its moisture.
- [ ] A moisture label cannot be forged or overwritten.
- [ ] No raw windrow or lot id appears; both are pickers showing moisture and free capacity.
- [ ] Moisture is unit-labelled and read-only, with the reading's age and the threshold line beside it.
- [ ] The bale dialog previews capacity and expected loss, and ends in an in-dialog mint receipt or refusal.
- [ ] A refused bale keeps the windrow curing and names the next check; provenance cannot be edited.
- [ ] A test names the wet-hay refusal and asserts no lot is minted.

## Core dependencies (out of scope)

- Drying physics, the maximum drying air temperature, spoilage and the combustion cap are engine-owned; the UI displays their results.
- Seeded daily weather drives windrow moisture; the UI shows the weather-derived value and never accepts a caller-declared label.
- Storage capacity, lot provenance and the ordinary hay lot are engine authority; the UI reflects them.
- Any value the engine does not publish keeps an honest unavailable state with a reason.
