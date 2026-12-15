# Corn header (8-row) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-32-corn-header-8row.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are bringing in the corn and sorghum with an 8-row header, feeling the machine eat a wide swath while you watch for lodged stalks, wet ground and the temptation to run it on the wrong crop. It should feel powerful, but unforgiving if you cut corners.

## Goals

- Represent the header end to end: acquire, mount, switch, set, cut, wear, repair, store, sell.
- Clearly separate new price ($22,000), used price ($11,550) and monthly lease ($495).
- Make the four-crop scope explicit and teach that `corn_early` is still corn - it does not make the header fit soybeans.
- Make running this header on soybeans a real 18% loss with a visible dollar consequence.
- Show test weight and moisture where the crop needs it.
- Make bin capacity and wet grain real gates.

## Where it appears

- **Guided Farm:** Shop card "Corn header (8-row)"; field quick action "Harvest corn"; header-bay card; Inbox lot report; journal; Holdings.
- **Manual:** Combine/header configure, harvest work order, settings form, storage handoff.
- **AI cockpit:** Trace shows the header choice, the mismatch decision if any, loss and storage.

## Core loop

1. **Notice** corn or sorghum is ready.
2. **Choose** buy, used, lease or switch from the grain header.
3. **Confirm** combine + header, with the 1-hour switch.
4. **Set** snap rolls, head height, gathering chains, concave and fan.
5. **Cut** and watch loss, tank fill and moisture.
6. **Store or dry** the grain.
7. **Review** the lot and decide repair/store/sell.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy new / used / lease | Shop → Header | Tab, payment | Asset after 7-day lead |
| Mount / switch | Combine detail → Configure | Header | Saved setup; switch cost shown |
| Adjust settings | Harvest dialog | Snap roll, height, chains, concave, fan, speed | Loss preview |
| Start harvest | Field quick action | Field, combine, operator | Work order; grain to tank |
| Store / dry | Pass card → Unload | Destination | Lot stored or sent to dryer |
| Repair / service | Header detail | Option | Restored condition; cost |
| Lay up / sell | Header detail | Shed / sale type | Stored or disposed |

- **Control specificity:** snap rolls, head height, gathering chains, concave and fan are sliders with their windows marked; the mismatch confirm names the field's crop and puts "Switch header" first as the default, with "Cut anyway" secondary.
- **Bounds, units, defaults:** every setting defaults to the middle of its window, clamps on blur and shows its unit; test weight appears only as a labelled 56 lb/bu conversion beside bushels, never as an editable input.
- **Picker over id:** field, combine, header and operator come from the farm's lists with current state (mounted header, acres, hours); no combine or header id is typed.

## Screens and panels

- **Shop card:** 8-row badge, 6.1 m, crop chips "Corn, Early corn, Sorghum, Sunflower", three labelled prices, 7-day delivery, starting condition 60.
- **Header bay:** combine + header slot, "Switch from grain header: ~1 hour", and a crop coverage strip with green/red chips.
- **Harvest dialog:** field moisture, lodging, stones, settings windows, loss preview, tank space, destination.
- **Mismatch confirm:** a modal that names the crop, the estimated 18% loss in bushels and dollars, and requires an explicit "Cut anyway" with the loss warning repeated in the result.
- **Pass card:** acres, bushels, loss, tank fill.
- **Lot card:** crop, bushels at 56 lb/bu where relevant, moisture, grade, and the header-attributed loss.
- **Storage handoff:** capacity, moisture check, dryer shortcut.

## Feedback and consequences

- **Before:** loss preview, switch hours, destination room, moisture warning.
- **After:** loss breakdown and the value of the harvested lot.
- **Alias teaching:** a tooltip on `corn_early` - "Early corn is still corn. It does not make this header work on soybeans."
- **Mismatch:** "Wrong header: about 18% of this soybean crop will be lost." After the pass, the lot shows the lost bushels and dollars.
- **Wet corn:** "Moisture 22% - dry before storage" with a shortcut.
- **Full bin:** blocked with alternatives.
- **Wear:** condition chip; low condition raises loss and breakdown risk.
- **In-dialog receipt:** after the pass the dialog keeps a receipt - field, acres, bushels, moisture, grade and header-attributed loss in bu and $ - with "Cut another field" and "Store or dry".
- **The deal is visible before commitment:** the harvest dialog shows switch time, tank room, the moisture gate and the loss preview in bu and $ before Start; a forced mismatch repeats the 18% figure in the confirm and again in the receipt.

## Progression and unlocks

- Appears when the player grows corn/sorghum or owns a combine.
- Tutorial chain: mount → set → cut one field → store → read the loss.
- Later objectives: switch between grain and corn headers in one week, cut lodged corn without a breakdown, avoid a mismatch, complete a season with one header.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| Non-combine mount | "Only mounts on a combine." | Pick a combine |
| Wrong crop | "This header covers corn, sorghum and sunflower only." | Switch header |
| Forced mismatch | "18% loss confirmed - cutting soybeans anyway." | Lot shows real loss; can stop |
| Lodged/wet field | "Lodging/wet ground will raise loss and risk." | Wait or proceed with warning |
| Rock ingestion | "Header damaged." | Repair |
| Sold header | "Already sold." | Refresh |

## Workers and automation

- Operator required; combine + header + operator as one crew.
- Auto-bind picks a valid set.
- Batch: switch, cut, unload, cut another field.
- Queued work resolves at Night; no robotic harvesting.

## Accessibility and comfort

- Keyboard control of every setting and the confirm dialog.
- Mismatch is announced with text, not just red.
- Units: bu, %, ac, kph, lb/bu.
- Reduced motion for pass animation.
- Focus trapped in the mismatch modal; Escape returns without cutting.
- At 360 px the mismatch modal keeps the crop name, the loss figure and both buttons in view with no horizontal overflow; the buttons sit in a labelled group with "Switch header" first.
- The coverage chips carry a word ("covers" / "does not cover") as well as green/red, accessible names match visible content, and axe reports no serious or critical violations with the modal open; slider thumbs are 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows corn and sorghum are row crops harvested by a combine and that a header is matched to a crop family.
- **Likely misconception:** early corn is a different crop, so the header will not fit it. The `corn_early` tooltip must say "Early corn is still corn" and the coverage strip must show it green.
- **First success:** mount the 8-row header, set snap rolls and head height, and bring in one corn field with the loss preview under its warning line.
- **Teaching order:** mount and switch from the grain header, the four-crop scope, settings and loss, test weight and moisture, storage handoff.
- **Safe practice:** a starter corn field is small enough that a first pass with a clumsy snap-roll setting still leaves a graded lot to learn from.

## Usability risks

- **Reading `corn_early` as a separate crop that unlocks soybeans** - prevention: the tooltip and the green/red coverage strip treat all corn as corn and soybeans as red; recovery: the mismatch modal names the soybean crop and repeats the loss before "Cut anyway".
- **Treating the three prices as interchangeable** - prevention: the new, used and lease tabs each show their number with a label and the lease's monthly unit; recovery: the purchase receipt repeats the chosen figure.
- **Cutting soybeans to clear a field fast** - prevention: the 18% estimate is shown in bushels and dollars and the default button is "Switch header"; recovery: the lot card shows the lost bushels and dollars, and the pass can be stopped.
- **Confusing test weight with yield** - prevention: the lot card labels 56 lb/bu as a conversion for bushels, not a bonus; recovery: the journal explains the grade and moisture effect.
- **The lease tab read as a purchase price** - prevention: the lease shows "$495/month" with the monthly unit and a term line; recovery: the receipt repeats the chosen option and its billing rhythm.
- **A wet-field warning dismissed while the bin refuses the lot** - prevention: the moisture gate and destination check are shown in the harvest dialog before Start; recovery: the storage handoff offers the dryer shortcut and keeps the lot.

## Emotional experience and pacing

- **Before:** anticipation of a wide, powerful pass through standing corn.
- **During:** focus and a little pride at the swath, with tension when stalks lodge or the ground is wet.
- **After:** satisfaction at a full tank and a clean lot; a sober, fair lesson after a forced mismatch.
- **Peak and ending:** the first full-width pass is the peak; the lot card with grade and moisture is the ending. Remove the temptation to feel clever about cutting the wrong crop.

## Juice and feedback moments

- **Header mount** (level 2): the 8-row bar drops into the combine slot and the coverage chips flip; reduced motion: instant chip update; sound: heavy clunk, opt-in.
- **Mismatch modal** (level 1): the loss figure stays on screen beside both buttons; reduced motion: same; sound: none.
- **Corn pass** (level 3): stalks feed in, bushels climb and the grain tank gauge fills; reduced motion: final gauge with a highlight; sound: dry stalk crackle, opt-in.
- **Lodged patch** (level 2): a short amber chip warns before the loss rises; reduced motion: static chip; sound: none.

## Open questions

- Does the 8-row width make the first pass feel powerful or merely slow on a small field?
- Which teaches the `corn_early` alias better: the tooltip, the coverage strip, or one guided example?
- Is the forced-mismatch path a useful lesson or just a punishment, and how often should the UI offer it?

## Acceptance criteria

- [ ] A student can mount, set, cut and store corn without JSON.
- [ ] New/used/lease prices are distinct.
- [ ] The four-crop scope is clear, and `corn_early` does not appear to unlock soybeans.
- [ ] Running on soybeans causes a visible 18% loss in the lot and sale value.
- [ ] Settings show windows and loss preview.
- [ ] Wet grain and full bins are gated with next steps.
- [ ] Wear/repair/lay-up/sale are reachable and settle once.
- [ ] The AI cockpit can replay the mismatch decision and its cost.
- [ ] Early corn reads as "Early corn" on chips and tooltips and never appears as a snake-case key.
- [ ] New, used and lease figures each carry a label and unit, and the lease is shown per month with its term.
- [ ] The mismatch estimate is shown in bu and $ for this field, and the resulting lot and sale value show the booked loss.
- [ ] Every setting is bounded to its window with a unit and a mid-window default.
- [ ] A test asserts the coverage strip marks all corn as covered and soybeans as not covered.

## Core dependencies (out of scope)

- Header loss, mismatch and test-weight math live in the engine.
- Setting windows may be constants; the UI shows what the engine publishes.
- Lodging and weather loss inputs are engine-side.
