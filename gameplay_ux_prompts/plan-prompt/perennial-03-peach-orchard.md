# Peach orchard - gameplay UX prompt

> Adapted from `prompts/plan-prompt/perennial-03-peach-orchard.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Peaches are the tender bet: soft fruit, thin margins, a tree that wakes early and can lose a crop to one cold night. You establish the block, keep the pruning and thinning windows, and learn to read frost like a farmer reads clouds. The reward is later - this run is about building something worth protecting.

## Goals

- Make the peach block a mid-priced, mid-horizon asset: $15,000 an acre, three years to bearing, 15,000 lb an acre at 50¢.
- Teach 800 chill hours and the early wake-up that makes peaches frost-tender.
- Show the prune window (350-60) and thin band (90-150) as seasonal appointments.
- Make frost exposure visible on the block and in the harvest outlook.
- Show the moderate biennial swing so the player plans for an off year.
- Keep NAV and block history honest across a 365-day run that cannot sell peaches.

## Where it appears

- **Guided Farm:** Shop > Perennials peach profile; a Peach block card with blossom map icon; a frost-watch chip in the weather rail; prune/thin alerts; NAV card.
- **Manual:** More Tools index > Perennials; block picker; Records directory > Fields > Orchard.
- **AI cockpit:** the model's establish/prune/thin choices and the frost note.

## Core loop

1. **Choose** a field and training system.
2. **Establish** and see the NAV structure.
3. **Prune** in the dormant window.
4. **Thin** inside the band.
5. **Watch** the chilling meter and frost outlook.
6. **Track** age to bearing and manage the block as an asset.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View profile | Shop > Perennials | - | 800 chill, year 3, cost, yield, price, windows |
| Establish | Block card > Establish | Field, acres, training | Block and structure; cash posts |
| Prune | Block card > Prune | Block | Window guarded; cost posted |
| Thin | Block card > Thin | Crop load % | Load inside 90-150, once per year |
| Inspect | Block card | - | Age, load, chill, frost exposure, NAV |
| Harvest | Block card > Harvest | Block | "Not bearing yet" until year three |
| Remove | Block card > Remove | - | Structure removed; salvage credited |

- **Control specificity:** acres are a bounded whole number (minimum 1, maximum the field's free acres, default the free acres); crop load is a bounded percent (step 1, default the 90-150 midpoint); the training system is a labelled option set with its cost and yield effect shown beside each.
- **Picker over id:** field and block are picked from the farm's lists with context ("South Field - 25 ac empty - well-drained"), and no block or field id is typed.

## Screens and panels

- **Profile card:** "Peach orchard - 800 chill hours - bears in year 3 - $15,000/acre - 15,000 lb/acre at 50¢/lb - dormant window 350-60 - thin to 90-150%".
- **Block card:** age tracker, chilling meter, a frost-watch chip, crop-load dial, prune/thin chips, NAV and next action.
- **Frost watch:** a spring forecast strip with risk bands and a plain note ("Peaches bloom early; a hard frost can cost the year's fruit").
- **Alert card:** prune and thin window notices with actions.
- **Not-bearing panel:** "Peaches first bear in year 3. This block is year 1 - the asset is the crop."
- **Empty state:** "No peach block yet. Peaches are tender and need a well-drained site."

## Feedback and consequences

- **Before establishing:** cost, NAV, years to bearing, and the frost caveat on the chosen site.
- **Before prune/thin:** window status, cost, and expected yield factor.
- **After:** ledger and block history entries.
- **Warnings:** window missed, already done, load outside the band, chill hours behind, frost risk tonight.
- **Off-year note:** after a heavy harvest in a later run, the card explains the lighter year to come.
- **In-dialog receipt:** establishing keeps a receipt - acres, training, cash posted, NAV added, year 1 of 3 - with "View block" and "Done"; prune and thin receipts state the cost and the yield-factor effect.
- **Deal visible before commitment:** the establish dialog shows cost, cash after, NAV, years to bearing and the frost caveat for the site; prune and thin show the window status, cost and expected yield factor.

## Progression and unlocks

- Unlocks with an orchard-capable field.
- Tutorial chain: profile -> establish -> prune -> thin -> read frost watch.
- Later: multiple stone-fruit blocks, frost protection (wind machines or irrigation), and a multi-year harvest.

## Failure and recovery

- "That field is not empty." -> "Choose another".
- "You need $45,000 more to establish."
- "Pruning is only allowed in the dormant window." -> "Schedule".
- "This block was already thinned this year." -> "View block".
- "The lien holder must release the fruit lot before sale."
- A failed establishment posts nothing.

## Workers and automation

- Pruning and thinning bind a crew; the crew panel shows them.
- Frost protection, if available, is a night-time chore with a cost.
- AI mode: the cockpit shows the model's choices and whether it respected the windows.

## Accessibility and comfort

- Frost risk uses words and icons, not color only.
- The crop-load dial has a numeric field and band words.
- The window is a calendar band with text.
- Chill hours show a value and a progress bar.
- Reduced motion stops the blossom animation.
- Keyboard path: block-card actions are Tab-reachable in order, the crop-load dial accepts arrow keys through its numeric field, Escape closes the establish dialog with a discard guard, and focus returns to the card.
- The frost-watch strip and the block card fit 360 px in one column with no horizontal overflow, action targets are at least 44 px, and the frost chip's accessible name is the risk word plus the note, so it passes axe without relying on color.

## Player mental model and learnability

- **Prerequisites:** the student has read a perennial profile and understands chill hours fill through winter.
- **Likely misconception:** a blossoming tree is a safe one. The frost-watch chip and strip explain that peaches bloom early and one cold night can cost the year.
- **First success:** establish a block and prune it once inside the 350-60 window while the frost-watch strip is visible.
- **Teaching order:** the profile and cost, establishment, the prune window, the thin band 90-150, the chill meter, then frost exposure.
- **Safe practice:** a failed establishment posts nothing, and the frost strip can be read every day without cost.

## Usability risks

- **Reading a blossom as a sure crop** - prevention: the frost-watch strip pairs risk bands with the plain note about a hard frost; recovery: the harvest outlook shows the exposure.
- **Missing the shorter thin window** - prevention: alerts arrive when the window opens and nears closing; recovery: "View block" shows what remains.
- **Pruning outside the window** - prevention: the action is disabled with the window dates; recovery: "Schedule" queues it.
- **Treating the off-year as a bug** - prevention: the biennial note explains the lighter year after a heavy one; recovery: planning is framed around it.
- **A disabled Prune with an invisible reason** - prevention: outside the window the button carries the dates; recovery: "Schedule" queues it.
- **Frost risk read as zero on a clear night** - prevention: the strip says "no frost expected" with the forecast source and time, never a bare blank; recovery: the harvest outlook shows the exposure if a cold night arrives.
- **Chill hours behind read as broken** - prevention: the meter shows hours so far against the requirement with the weather context; recovery: the season-so-far explanation on the card.

## Emotional experience and pacing

- **Before:** tenderness - soft fruit, thin margins, a fragile tree.
- **During:** vigilance - prune, thin, watch the frost strip in spring.
- **After:** relief if frost passes; disappointment handled as a lesson if it does not.
- **Peak and ending:** a frost night survived is the peak; the NAV and history review is the ending.

## Juice and feedback moments

- **Establish block** (level 2): the peach tile appears and NAV posts; reduced motion: instant; sound: planting thud, opt-in.
- **Frost-watch chip** (level 1): the chip changes word and icon with the risk band, not color alone; reduced motion: same; sound: none.
- **Prune in window** (level 1): the chip turns done; reduced motion: static; sound: shears, opt-in.

## Open questions

- Does frost exposure feel like weather the player can respond to, or like bad luck?
- Is the 90-150% thin band distinct enough from apple and cherry without a comparison?
- Should frost protection appear in the tutorial or only after the first frost loss?

## Acceptance criteria

- [ ] A student can establish and manage a peach block without reading JSON or a tool name.
- [ ] Cost, NAV and years to bearing appear before commitment.
- [ ] No peach sale is implied inside a single 365-day run.
- [ ] Frost exposure is visible and explained.
- [ ] Prune and thin obey window and once-per-year rules.
- [ ] Alerts are actionable and history persists.
- [ ] Removal is single-posting and clears NAV.
- [ ] No raw tool name, block id or field id appears on the block card or dialogs; entities are pickers with labels.
- [ ] Acres and crop load are bounded, unit-labelled and defaulted, and frost risk is carried by words and icons, not color alone.
- [ ] The establish dialog shows cost, cash after, NAV and years to bearing before commitment, and establishing ends in an in-dialog receipt.
- [ ] The frost strip and card fit 360 px without horizontal overflow, with 44 px action targets and an axe-clean frost chip.

## Core dependencies (out of scope)

- The yield factor curve, biennial strength, grade thresholds and chill requirement are engine math.
- Frost exposure and hardiness come from the weather and water-rights systems; the UI shows the signal.
- NAV basis versus resale is a scoring detail.
- The bearing-age gate and horizon are engine rules.
