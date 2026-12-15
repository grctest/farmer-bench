# Wet-soil nitrogen loss farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/04-wet-soil-nitrogen-loss-farmer.md`. Focus: the Guided Farm experience of keeping nitrogen in the root zone through a wet spring - mineralization, denitrification, leaching and the mass-balance receipt.

## Player fantasy

You think of the soil's nitrogen as a bank account you can actually read. Warm wet days pay in through mineralization; a saturated week quietly drains it out through denitrification and leaching; and the drainage tiles decide how fast the water - and the nitrate - leaves. You want to open the Nitrogen tab after a wet spell, see exactly what went in, what the crop took, what left the field, and what is left, and time the next application with that receipt in hand instead of guessing.

## Goals

- **Read the pool:** mineral N and its saturation state per field, before any application decision.
- **See the weather move it:** warm, wet days mineralize N into the plant-available pool, with the change attributed to the day's temperature and moisture.
- **See the loss:** saturated conditions denitrify and leach nitrate, with each pathway shown separately, not as one silent "N decreased".
- **Include drainage:** tile drainage changes waterlogging and the timing of loss, and the player can see the interaction.
- **Reconcile the budget:** applied N minus crop uptake, export and losses against the measured pool change, with a receipt that balances or shows its residual.
- **Choose timing:** the wet-spring retention state is visible at application time, and an unavailable retention discount is stated rather than implied.
- **Reward keeping N:** the season recap connects the loss pathways to yield and profit, so timing is a lesson, not a hunch.

## Where it appears

- **Guided Farm:** Field desk > Nitrogen tab - a pool card, a saturation chip, a flux list, and a balance receipt; the Fertilize wizard with a wet-spring timing note; a Wet spell card after a saturated run; and the season recap's N ledger.
- **Manual:** field-status and soil-report forms plus the fertilize work order, with field pickers, product and rate, and the N pool readout.
- **AI cockpit:** the soil-N, drainage and fertilize calls the model made, the flux deltas returned, and any rejected call with its code.

## Core loop

1. **Notice** the pool card: mineral N, saturation band, and the last wet spell's losses.
2. **Choose** whether to apply, wait for a drier window, or improve drainage first.
3. **Confirm** the application with the rate, the cost, the retention state and the expected pool change in view.
4. **See** the next wet spell's denitrification and leaching posts, and the balance receipt update.
5. **Plan** the next application against the receipt and the crop's uptake stage.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the N pool | Nitrogen tab | Field | Mineral N, saturation band, drainage state |
| Read the flux list | Nitrogen tab > Fluxes | Field, day range | Mineralization, denitrification, leaching, drainage removal |
| Apply fertilizer | Fertilize wizard | Field, product, rate, date | Work order; pool gains nutrient units; retention state shown |
| Read the balance | Nitrogen tab > Receipt | Field, season | Applied, uptake, export, losses, pool change, residual |
| Inspect drainage | Field card > Water | Field | Tile drainage volume and its effect on saturation |
| Review the N ledger | Season recap | - | Season N in, N out, yield and margin |

- **Fertilize wizard controls:** field is a named label; product is a picker whose card itemizes N-P-K units; rate is a bounded number (kg product/ha, min-max-step, unit chip) with the nutrient units echoed beside it; the date is bounded to the season and defaulted to the first trafficable day, and the saturation band plus wet-spring retention state refresh for that date before Confirm.

## Screens and panels

- **Pool card:** a large mineral-N figure in kg/ha, a saturation band (dry, moist, saturated, ponded) with the band's reason, and a small trend line.
- **Flux list:** four rows - mineralized, denitrified, leached, drained - each with a signed number, an icon, and the day or spell that caused it; a total line sums them.
- **Balance receipt:** a two-column ledger, "added" (fertilizer, mineralization) against "removed" (uptake, export, denitrification, leaching), ending in the measured pool change and a residual line.
- **Fertilize timing note:** the wet-spring state - "Wet spring: retention not applied at completion" when the engine does not pass it, never a fabricated discount.
- **Wet spell card:** the spell's days, mm, saturation peak, and the loss it caused by pathway.
- **Empty state:** "No nitrogen fluxes recorded yet. Warm, wet days will start the ledger." with a link to the field.

## Feedback and consequences

- **Before commitment:** the application preview shows product, nutrient units, cost, the wet-spring state and the expected pool change - labelled as an estimate where it is one.
- **After commitment:** a journal line such as "Urea 46-0-0 on Mill Field: +42 kg N/ha. Wet spring: retention not applied. Pool 61 kg N/ha." and the receipt updating.
- **Warnings:** a saturated spell longer than two days, a leaching rate above the season norm, and a pool below the crop's stage demand - each with the field and the number.
- **Never hide:** which pathway removed N, the residual in the balance, or the fact that retention was unavailable rather than zero.

- **In-dialog receipt:** the fertilize receipt repeats product and nutrient units, the pool before -> after, cost, the retention line - or "not applied" - and the residual it leaves in the balance; it stays on screen with "Do another field" rather than collapsing into a toast.

## Progression and unlocks

- **New player:** the pool card and one application; the flux list opens after the first warm wet day.
- **Mid game:** the balance receipt and the drainage interaction unlock after the first saturated spell.
- **Later:** multi-field N comparison and the season ledger appear once the player has completed a full wet spring.

## Failure and recovery

- "The field is too wet to apply: trafficability blocked." -> the wizard names the next dry window.
- "The balance does not close: residual 4 kg N/ha." -> the receipt shows the residual plainly instead of forcing it to zero.
- "Retention detail is unavailable for this application." -> the timing note says so and the preview omits the discount.
- "No drainage system on this field." -> the drainage row shows "not tiled" rather than a zero that looks like a measurement.

## Workers and automation

- Fertilizer application is a work order: the crew panel shows the spreader, operator and phase, and the order waits on a trafficable window.
- Tile drainage inspection can be queued as a field task; the Nitrogen tab links to it when saturation persists.

## Accessibility and comfort

- Keyboard path: Field desk -> Nitrogen tab -> flux row -> fertilize wizard -> confirm.
- Pathways use icon plus label ("denitrified", "leached"), never colour alone; gains and losses use a plus or minus sign as well as colour.
- All N figures carry kg N/ha; the pool, the receipt and the journal use the same unit and tabular figures.
- Reduced motion: the pool trend line renders statically; count-ups snap to final values.
- Plain copy: "denitrification" is explained first as "nitrate lost to the air in saturated soil", and "leaching" as "nitrate washed below the roots".

- At 360 px the balance receipt's two columns become stacked "added" and "removed" lists that keep each figure with its label, with no horizontal overflow; wizard steppers and date controls are 44 px targets.
- Axe clean with the fertilize wizard open; the saturation chip reads "saturated" in words, and each signed flux ("-12 kg N/ha") is in the accessible name, not only in the sign colour.

## Player mental model and learnability

- **Prerequisites:** the student knows nitrogen feeds the crop, that water moves through soil, and that drainage removes water.
- **Likely misconception:** that applied N stays in the soil until the crop uses it. The wet spell card shows the same field before and after saturation, with the loss split by pathway, so the pool is visibly leaky.
- **First success:** reading the receipt after a wet spell and seeing that mineralization added N while leaching removed more.
- **Teaching order:** pool -> mineralization -> saturation -> denitrification and leaching -> drainage -> timing -> the receipt.
- **Safe practice:** Practice mode; applications are previewed, and a wet-spring loss is replayed rather than punished in the first season.

## Usability risks

- **"More fertilizer" is assumed to always help** - prevention: the receipt shows what leaves after application and the timing note warns about a wet spring; recovery: the N ledger compares the season's applications with the pool.
- **The pool number is trusted as exact** - prevention: the pool is labelled an engine estimate with its inputs; recovery: soil-test history shows the variation.
- **Leaching is blamed on drainage alone** - prevention: the flux list separates denitrification from leaching and shows drainage volume beside both; recovery: the wet spell card replays the sequence.
- **Trust risk:** a retention discount could be implied when the engine did not apply it - prevention: the note says "not applied" explicitly; recovery: the receipt shows no retention line.

- **An unavailable retention discount read as zero** - prevention: the note says "retention not applied" beside the rate, never a silent 0; recovery: the receipt has no retention line and the N ledger explains the season.
- **A rate field that accepts any number** - prevention: the rate is bounded to the product's engine band with a kg product/ha chip and a default; recovery: an out-of-band entry is clamped on blur with the valid range stated.

## Emotional experience and pacing

- **Before:** watchful - the forecast is wet and the pool matters.
- **During:** concentration while choosing between applying now and waiting for a dry window.
- **After:** clarity from the receipt, whether the news is good or bad.
- **Peak and ending:** the peak is the wet spell resolving and the receipt balancing; the ending is the season N ledger. Remove the feeling of a silent drain: every loss is named.

## Juice and feedback moments

- **Wet spell ends** (level 2): the saturation chip steps down and the flux list settles its loss rows; reduced motion: final rows only; sound: a soft water fade, opt-in.
- **Receipt balances** (level 2): the residual line settles to its value with a small tick mark when it is within tolerance; reduced motion: static tick; sound: one neutral click, opt-in.
- **Application completes** (level 3): the pool figure counts to its new value and the receipt gains an "added" row; reduced motion: final figures; sound: a spreader pass, opt-in.

## Open questions

- Does the residual line teach more when it is shown in kg or as a percent of applied N?
- Should the wet-spring timing note ever block an application, or only advise?
- How much drainage detail is useful before the Nitrogen tab becomes an engineering screen?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The pool card shows mineral N and saturation before any application.
- [ ] A saturated spell visibly removes N, split into denitrification and leaching.
- [ ] Tile drainage is shown as an influence on saturation and loss timing.
- [ ] The balance receipt reconciles applied, uptake, export and losses against the pool change, residual included.
- [ ] The wet-spring retention state is shown honestly, including "not applied" when the engine does not pass it.
- [ ] Any N flux the engine does not publish shows an unavailable state rather than a zero.

- [ ] No raw tool name, JSON or field id appears on the pool card, flux list or fertilize wizard; fields and products are named.
- [ ] The rate is bounded and unit-labelled (kg product/ha) with nutrient units itemized, and defaulted to a defensible value.
- [ ] The wizard shows pool, saturation, cost and the wet-spring state before Confirm, and the receipt repeats them after.
- [ ] The balance receipt shows its residual rather than forcing it to zero, and an unpublished flux says "not published".
- [ ] A test names the behaviour: a saturated spell posts denitrification and leaching as separate rows and the receipt still balances against the pool change.

## Core dependencies (out of scope)

- Mineralization, denitrification, nitrate leaching and the nutrient mass balance are engine systems; the UI reads their values and never recomputes them.
- Tile drainage volume and its effect on saturation remain engine authority.
- Wet-spring retention application at fertilizer completion is an engine wiring concern; the UI reports its state.
- Crop uptake and yield settlement remain engine authority.
