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

## Acceptance criteria

- [ ] A student can establish and manage a peach block without reading JSON or a tool name.
- [ ] Cost, NAV and years to bearing appear before commitment.
- [ ] No peach sale is implied inside a single 365-day run.
- [ ] Frost exposure is visible and explained.
- [ ] Prune and thin obey window and once-per-year rules.
- [ ] Alerts are actionable and history persists.
- [ ] Removal is single-posting and clears NAV.

## Core dependencies (out of scope)

- The yield factor curve, biennial strength, grade thresholds and chill requirement are engine math.
- Frost exposure and hardiness come from the weather and water-rights systems; the UI shows the signal.
- NAV basis versus resale is a scoring detail.
- The bearing-age gate and horizon are engine rules.
