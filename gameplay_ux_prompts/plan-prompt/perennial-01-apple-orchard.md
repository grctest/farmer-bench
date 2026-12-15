# Apple orchard - gameplay UX prompt

> Adapted from `prompts/plan-prompt/perennial-01-apple-orchard.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You plant trees you will not harvest this year - and that is the point. The apple block is a decades-long bet: 900 chill hours to wake it, four years before a single fruit, and a NAV line that grows quietly while you prune, thin and wait. You are not playing a season; you are starting an orchard.

## Goals

- Make the orchard a capital asset, not a broken crop: it appears in Holdings and NAV from day one.
- Be honest about the horizon: an apple block cannot bear fruit inside one 365-day run, and the game says so with warmth, not an error.
- Teach the annual care rhythm: dormant pruning in the winter window, fruit thinning inside the crop-load band, once per year each.
- Show chill hours as a weather-driven sleep meter.
- Make the training system a real choice: more yield versus more establishment cost.
- Show the biennial and overload effects so the player understands why a heavy year is followed by a light one.
- Let the block be sold or removed with a clear salvage story.

## Where it appears

- **Guided Farm:** a "Perennials" section in the Shop; an Orchard block card on the farm map; a prune/thin suggestion in the plan queue; an inbox alert when a window opens or closes; a NAV card in Holdings.
- **Manual:** More Tools index > Perennials (view profiles, establish, prune, thin, harvest, remove, sell fruit); the block picker in the action dialog; Records directory > Fields > Orchard.
- **AI cockpit:** the model's establish/prune/thin decisions and the "not bearing" outcome, shown as an honest horizon note.

## Core loop

1. **Choose** a site with an empty field and enough cash.
2. **Establish** the block: pick a training system and watch the structure and NAV appear.
3. **Prune** in the dormant window, once a year.
4. **Thin** fruit inside the crop-load band, once a year.
5. **Check** the age tracker: "Year 2 of 4 until bearing".
6. **Watch** NAV, alerts and the chilling meter until the block matures in a later run.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View profiles | Shop > Perennials | - | Chill hours, bearing age, cost, yield, price, windows |
| Establish block | Orchard card > Establish | Field, acres, training system | Block + structure; cash posts once |
| Prune block | Orchard card > Prune | Block | Dormant-window guarded; cost posted; penalty avoided |
| Thin fruit | Orchard card > Thin | Crop load % | Load set inside the band, once per year |
| Inspect block | Orchard card | - | Age, load, chill, prune/thin status, NAV, history |
| Harvest | Orchard card > Harvest | Block | "Not bearing yet" until year four |
| Sell fruit | Lot card > Sell | Lot, buyer | Fruit lot sold at grade price |
| Remove block | Orchard card > Remove | - | Structure removed; salvage credited |

- **Control specificity:** acres are a bounded whole number (minimum 1, maximum the field's free acres, step 1, default the field's free acres); the crop load is a bounded percent (step 1, default the band midpoint) and the training system is a small labelled set with its cost and yield effect shown beside each option.
- **Picker over id:** the field and the block are chosen from the farm's lists with context ("Hill Quarter - 40 ac empty - well-drained"); no block id or field id is typed.

## Screens and panels

- **Profile card:** "Apple orchard - 900 chill hours - bears in year 4 - $18,000/acre to establish - 20,000 lb/acre at 45¢/lb - dormant window 350-70 - thin to 100-160% crop load".
- **Block card:** age tracker, chilling meter, crop-load dial with its band, prune and thin status chips, a NAV line, and the next action.
- **NAV card:** establishment basis, current value and what removal would pay, with the difference explained.
- **Alert card:** "Prune window opens in 5 days" and "Thin window closes in 10 days", each with the enabling action.
- **Not-bearing panel:** "Apple trees first bear in year 4. This block is year 2. It is earning NAV, not fruit." with a link to the orchard timeline.
- **Empty state:** "No orchard blocks. Establishing one is a multi-year investment."

## Feedback and consequences

- **Before establishing:** total cost, NAV added, years to first fruit and the training-system trade-off.
- **Before pruning/thinning:** the window status, the cost and the penalty avoided or missed.
- **After:** the ledger line, the block state change and a journal note.
- **Warnings:** window closed, already done this year, crop load out of band, cash low, chill hours behind.
- **Honest outcome:** a harvest attempt before bearing age returns an explanation, not a failure sound.
- **In-dialog receipt:** establishing keeps a receipt - acres, training system, cash posted, NAV added and year 1 of 4 - with "View block" and "Done"; pruning and thinning receipts state the cost and the penalty avoided.
- **Deal visible before commitment:** the establish dialog shows total cost, cash after, NAV added, years to bearing and the training trade-off before the player confirms; prune and thin show the window status and the cost.

## Progression and unlocks

- Unlocks once the player owns a field and can afford an establishment cost.
- Tutorial chain: view profile -> establish -> prune once -> thin once -> read the age tracker.
- Later: multiple blocks, training-system comparison, and a multi-season orchard save where the trees finally bear.

## Failure and recovery

- "That field is not empty; choose another or remove the current use."
- "You need $90,000 more to establish 5 acres."
- "Pruning is only allowed in the dormant window (day 350-70)." -> "Schedule for the window".
- "You already pruned this block this year." -> "View block".
- "The fruit lot is pledged against a lien; release it before sale."
- A failed establishment rolls back and posts nothing.

## Workers and automation

- Establishment, pruning and thinning are work orders that bind a crew; the crew panel shows them.
- The foreman can handle routine pruning once the player sets the priority.
- AI mode: the cockpit shows the model's choices and explains that no fruit sale is possible this run.

## Accessibility and comfort

- The dormant window is shown as a calendar band with text dates as well as day numbers.
- The crop-load dial is paired with a numeric input and the band in words.
- Chill hours are a number with a progress bar and a sentence.
- The age tracker is a simple "Year N of M" with a timeline.
- Reduced motion stops the leaf animation.
- Keyboard path: the block card's Establish/Prune/Thin/Harvest/Remove buttons are Tab-reachable in order, the crop-load dial is also a numeric field so arrow keys work, Escape closes the establish dialog with a discard guard, and focus returns to the card.
- At 360px the profile card's long spec sentence wraps into labelled lines (chill, bearing age, cost, yield, price, windows) with no horizontal overflow, every action target is at least 44 px, and the chilling meter's accessible name includes the hour count and requirement.

## Player mental model and learnability

- **Prerequisites:** the student owns a field, can read a season as 365 days, and understands an asset has a value even before it produces.
- **Likely misconception:** a harvest button means fruit this year. The block card says "Year 2 of 4 until bearing" beside the harvest action, and the not-bearing panel explains NAV is the crop for now.
- **First success:** establish a block, then prune it once inside the dormant window and see the status chip change.
- **Teaching order:** the profile and cost, establishment and NAV, the dormant prune window, thinning to the crop-load band, the age tracker, then the chill meter.
- **Safe practice:** a failed establishment rolls back and posts nothing, and the block can be inspected any time.

## Usability risks

- **Expecting fruit in the first run** - prevention: the profile and establish preview state the four-year wait; recovery: the not-bearing panel offers the orchard timeline instead of an error.
- **Pruning outside the dormant window** - prevention: the prune action shows the window band and is disabled outside it; recovery: "Schedule for the window" queues the task.
- **Thinning outside the crop-load band** - prevention: the dial shows 100-160% with the band in words; recovery: the block card explains the overload penalty.
- **Mistaking NAV for cash** - prevention: the NAV card separates book value from what removal would pay; recovery: the difference is explained in a sentence.
- **A disabled Prune with an invisible reason** - prevention: outside the dormant window the button keeps the window dates beside it ("Opens day 350, closes day 70") and the action stays discoverable; recovery: "Schedule for the window" queues it.
- **Chill hours read as zero when not yet measured**: prevention: the meter says "0 of 900 hours so far" with the season progress, never a bare zero that looks broken; recovery: the weather rail explains a warm winter.
- **A harvest button read as a promise**: prevention: the harvest action carries "Year N of 4" on its face and the not-bearing panel is one click away; recovery: the timeline shows when it can bear.

## Emotional experience and pacing

- **Before:** curiosity about a long bet and the cost of trees.
- **During:** patient stewardship - prune once, thin once, watch the chill meter fill.
- **After:** quiet satisfaction that the asset grew while nothing was harvested.
- **Peak and ending:** the first prune inside the window is the peak; reading the NAV line at the season's end is the ending. Remove the feeling of a broken crop.

## Juice and feedback moments

- **Establish block** (level 2): the orchard tile appears with the structure and the NAV card posts; reduced motion: instant tile and value; sound: planting thud, opt-in.
- **Prune in window** (level 1): the chip turns done and the penalty-avoided line shows; reduced motion: static chip; sound: shears, opt-in.
- **Chill meter** (level 1): the bar fills through the winter with the hour count in text; reduced motion: static number; sound: none.
- **Window alert** (level 1): the inbox card names the action and days remaining; reduced motion: same; sound: none.

## Open questions

- Is a four-year horizon motivating or discouraging for a student who may only play one season?
- Does the training-system choice read as a real trade-off at the establish dialog?
- Should the chill meter explain what chill hours are, or assume a fruit-growing student knows?

## Acceptance criteria

- [ ] A student can establish an orchard block without reading JSON or a tool name.
- [ ] The cost, NAV added and years to bearing are shown before establishment.
- [ ] The game states plainly that no apple sale is possible in a single 365-day run.
- [ ] Prune and thin are only possible inside their windows and once per year.
- [ ] Crop load inside the band changes the outcome; an overloaded block shows the penalty.
- [ ] Alerts for window opening and closing are actionable.
- [ ] Removal credits salvage once and removes the NAV structure.
- [ ] No raw tool name, block id or field id appears on the orchard card or the establish dialog; entities are pickers with labels.
- [ ] Acres, crop load and training options are bounded, unit-labelled and defaulted, and the chilled-hour meter states hours of requirement.
- [ ] The establish dialog shows cost, cash after, NAV added and years to bearing before commitment, and establishing ends in an in-dialog receipt.
- [ ] The block card and dialogs are usable at 360 px with no horizontal overflow and every action target at least 44 px.

## Core dependencies (out of scope)

- The yield factor curve, biennial strength, grade thresholds and chill-hour requirement are engine math.
- NAV basis versus removal resale is a scoring detail; the UI must show the numbers the engine actually uses.
- Whether a block can bear within a run is set by the bearing-age rule and the horizon.
- Frost and chilling come from the weather system; the UI displays the signal.
