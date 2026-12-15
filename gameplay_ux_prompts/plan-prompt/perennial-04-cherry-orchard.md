# Cherry orchard - gameplay UX prompt

> Adapted from `prompts/plan-prompt/perennial-04-cherry-orchard.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You plant the long shot. Cherries need a thousand chill hours and five full years before the first fruit - the longest wait in the game - and the best fruit price of any orchard. This is the block you buy for the farm your grandchildren will run. Your job this season is to start it well and keep it cared for.

## Goals

- Make the cherry block the ultimate long-horizon asset: $20,000 an acre, 10,000 lb an acre at 90¢, five years to bearing.
- Be honest and kind about the wait: no cherry sale in a single 365-day run, but a real NAV and a real orchard.
- Teach 1,000 chill hours - the highest requirement of any crop - as a meter the weather fills.
- Show the winter prune window (355-65) and the thin band (105-165).
- Explain the biennial swing and why a heavy cherry year is followed by a lighter one.
- Make removal and salvage transparent, including the difference between NAV basis and resale value.

## Where it appears

- **Guided Farm:** Shop > Perennials cherry profile; a Cherry block card with a five-year timeline; prune/thin alerts; Holdings NAV card; an inbox note at each orchard anniversary.
- **Manual:** More Tools index > Perennials (establish, prune, thin, harvest, remove, sell fruit); block picker; Records directory > Fields > Orchard.
- **AI cockpit:** the model's long-horizon reasoning and the NOT_BEARING outcome, with the NAV play spelled out.

## Core loop

1. **Choose** a good site and training system.
2. **Establish** and watch the structure and NAV appear.
3. **Prune** in the winter window, once.
4. **Thin** inside the band, once.
5. **Watch** the five-year tracker and chill meter.
6. **Keep** the asset healthy across seasons until it bears in a later run.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View profile | Shop > Perennials | - | 1000 chill, year 5, cost, yield, price, windows |
| Establish | Block card > Establish | Field, acres, training | Block and structure; cash posts |
| Prune | Block card > Prune | Block | Window guarded; cost posted |
| Thin | Block card > Thin | Crop load % | Load inside 105-165, once per year |
| Inspect | Block card | - | Age, load, chill, history, NAV, resale |
| Harvest | Block card > Harvest | Block | "Not bearing yet" until year five |
| Remove | Block card > Remove | - | Structure removed; salvage credited |

- **Control specificity:** acres are a bounded whole number (minimum 1, maximum the field's free acres, default the free acres); crop load is a bounded percent (step 1, default the 105-165 midpoint); the training system is a labelled option set with cost and yield effect beside each.
- **Picker over id:** field and block are picked from the farm's lists with context ("East Block - 20 ac empty - well-drained"), and the removal preview repeats both the NAV basis and the resale figure in words.

## Screens and panels

- **Profile card:** "Cherry orchard - 1000 chill hours - bears in year 5 - $20,000/acre - 10,000 lb/acre at 90¢/lb - dormant window 355-65 - thin to 105-165%".
- **Five-year timeline:** five columns with the current year lit and a caption: "This run is one step on a longer road."
- **Block card:** age tracker, chilling meter, crop-load dial, prune/thin chips, NAV and resale side by side.
- **Alert card:** window notices with actions.
- **Not-bearing panel:** "Cherries first bear in year 5 - the longest wait in the game. This block is year 2. It is building value."
- **Empty state:** "No cherry block. The highest price and the longest wait."

## Feedback and consequences

- **Before establishing:** total cost, NAV added, resale estimate and years to bearing.
- **Before prune/thin:** window status, cost and yield factor.
- **After:** ledger and history entries.
- **Warnings:** window closed, already done, load out of band, chill behind, cash low.
- **Salvage clarity:** "Book value $X; removal pays $Y" with a short explanation, never a vague promise.
- **In-dialog receipt:** establishing keeps a receipt - acres, training, cash posted, NAV added, resale estimate and year 1 of 5 - with "View block" and "Done"; removal's receipt states the book value removed and the salvage credited.
- **Deal visible before commitment:** the establish dialog shows total cost, cash after, NAV added, resale estimate and years to bearing; the remove dialog shows both NAV basis and what removal pays before the player confirms.

## Progression and unlocks

- Unlocks with an orchard-capable field and the cash for the most expensive establishment after grapes.
- Tutorial chain: profile -> establish -> prune -> thin -> inspect NAV and resale.
- Later: a long save where the block finally bears, and multiple stone-fruit blocks.

## Failure and recovery

- "That field is not empty."
- "You need $80,000 more to establish this block."
- "Pruning is only allowed in the dormant window." -> "Schedule".
- "This block was already thinned this year."
- "The fruit lot cannot be sold while the lien is active."
- Failed actions change nothing and keep the form.

## Workers and automation

- Establishment, pruning and thinning bind crews; the crew panel shows them.
- The foreman can carry out window tasks once queued.
- AI mode: the cockpit highlights whether the model understood the five-year gate or wasted calls trying to harvest.

## Accessibility and comfort

- The five-year timeline is text-first ("Year 2 of 5: not bearing").
- The window is a calendar band with text.
- The crop-load dial has a numeric field.
- NAV and resale are a labelled two-column table.
- Reduced motion stops the blossom animation.
- Keyboard path: block-card actions are Tab-reachable in order, the crop-load dial accepts arrow keys through its numeric field, Escape closes the establish dialog with a discard guard, and focus returns to the card.
- At 360 px the five-year timeline and the NAV/resale table stack in one column without horizontal overflow, action targets are at least 44 px, and the timeline's accessible name reads the same "Year 2 of 5: not bearing" sentence it shows.

## Player mental model and learnability

- **Prerequisites:** the student understands a perennial can be an asset before it bears, and has seen chill hours on another block.
- **Likely misconception:** five years is unreachable, so the block is pointless. The five-year timeline with the current year lit shows this run is one step, and NAV plus resale show what was built.
- **First success:** establish a cherry block, then prune once inside the 355-65 window and see the year tracker advance.
- **Teaching order:** the profile, establishment and the NAV-versus-resale pair, the prune window, the thin band 105-165, the chill meter, the five-year tracker.
- **Safe practice:** failed actions keep the form, and the block is inspectable without spending.

## Usability risks

- **Trying to harvest before year five** - prevention: the harvest action explains "Not bearing yet" with the year count; recovery: the not-bearing panel links to the timeline.
- **Confusing NAV with what removal pays** - prevention: the block card shows them side by side and the salvage line says "Book value $X; removal pays $Y"; recovery: the remove preview repeats both.
- **Missing the winter window** - prevention: alerts name the window and days remaining; recovery: "Schedule" queues the prune.
- **Reading 1,000 chill hours as certain** - prevention: the meter is weather-filled with a number and a sentence; recovery: a behind year is explained on the card.
- **A disabled Prune with an invisible reason** - prevention: outside the 355-65 window the button carries the dates; recovery: "Schedule" queues the prune.
- **A five-year tracker read as broken when the year does not advance**: prevention: the tracker states the season boundary at which it advances; recovery: the timeline caption says this run is one step.
- **A resale estimate read as guaranteed**: prevention: the resale figure is labelled an estimate beside the NAV basis; recovery: the removal receipt posts the actual salvage.

## Emotional experience and pacing

- **Before:** ambition - the long shot, the highest price, the longest wait.
- **During:** patient care - prune, thin, watch the chill meter and the five-year tracker.
- **After:** pride in a valuable asset and a clean history.
- **Peak and ending:** the first prune in the window is the peak; reviewing NAV and resale at season end is the ending. Remove the sense of a wasted year.

## Juice and feedback moments

- **Establish block** (level 2): the cherry tile appears with the five-year timeline lit at year 1; reduced motion: instant; sound: planting thud, opt-in.
- **Year advance** (level 2): the timeline column advances with the caption; reduced motion: static highlight; sound: none.
- **Prune in window** (level 1): the chip turns done with the cost line; reduced motion: same; sound: shears, opt-in.

## Open questions

- Does a five-year horizon work as motivation when a run is one year?
- Is the NAV-versus-resale mismatch understandable enough to teach trust rather than suspicion?
- Should the thousand-hour chill requirement have its own primer as the game's highest?

## Acceptance criteria

- [ ] A student can establish and manage a cherry block without reading JSON or a tool name.
- [ ] Cost, NAV and the five-year wait are shown before commitment.
- [ ] The game never implies a cherry sale inside one 365-day run.
- [ ] Prune and thin respect windows and once-per-year limits.
- [ ] The biennial effect is explained when it applies.
- [ ] Removal shows salvage and clears NAV once.
- [ ] Alerts and history are actionable and durable.
- [ ] No raw tool name, block id or field id appears on the block card or dialogs; entities are pickers with labels.
- [ ] Acres and crop load are bounded, unit-labelled and defaulted, and NAV and resale are shown as separate labelled figures.
- [ ] The establish dialog shows cost, cash after, NAV, resale estimate and years to bearing before commitment, and establishing ends in an in-dialog receipt.
- [ ] The five-year timeline and NAV/resale table stack at 360 px without horizontal overflow, and the timeline's accessible name matches its visible text.

## Core dependencies (out of scope)

- The yield factor curve, biennial strength, grade thresholds and chill requirement are engine math.
- NAV basis versus removal resale is a scoring mismatch the UI must present honestly, not paper over.
- The five-year bearing gate and horizon are engine rules.
- Weather-driven chilling and frost come from the simulation.
