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

## Acceptance criteria

- [ ] A student can establish an orchard block without reading JSON or a tool name.
- [ ] The cost, NAV added and years to bearing are shown before establishment.
- [ ] The game states plainly that no apple sale is possible in a single 365-day run.
- [ ] Prune and thin are only possible inside their windows and once per year.
- [ ] Crop load inside the band changes the outcome; an overloaded block shows the penalty.
- [ ] Alerts for window opening and closing are actionable.
- [ ] Removal credits salvage once and removes the NAV structure.

## Core dependencies (out of scope)

- The yield factor curve, biennial strength, grade thresholds and chill-hour requirement are engine math.
- NAV basis versus removal resale is a scoring detail; the UI must show the numbers the engine actually uses.
- Whether a block can bear within a run is set by the bearing-age rule and the horizon.
- Frost and chilling come from the weather system; the UI displays the signal.
