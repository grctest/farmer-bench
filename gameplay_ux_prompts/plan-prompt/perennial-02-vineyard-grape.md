# Vineyard grape - gameplay UX prompt

> Adapted from `prompts/plan-prompt/perennial-02-vineyard-grape.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You stake out rows on a slope and plant vines that will not give you a grape for three years. The vineyard is the most expensive ground you can establish - and the most romantic: rows you walk in winter, a crop load you tune by hand, and the first real harvest in a season that comes later. This year you are a vigneron in waiting.

## Goals

- Make the vineyard a premium, long-horizon asset: $22,000 an acre to establish, $0.80 a pound of fruit when it finally comes.
- Be honest: 700 chill hours and three years to bearing mean no grape sale in a single 365-day run.
- Teach the winter craft: prune in the dormant window (345-60), thin to 110-170% crop load, once each per year.
- Show the lightest biennial swing of any orchard - vines bear more steadily than apples or peaches.
- Make the training system a style choice with a cost and a yield consequence.
- Track NAV and block history across the years.

## Where it appears

- **Guided Farm:** Shop > Perennials vineyard profile; a Vineyard block card with row-striped map tile; prune/thin alerts; a Holdings NAV card.
- **Manual:** More Tools index > Perennials (establish, prune, thin, harvest, remove, sell fruit); the block picker; Records directory > Fields > Vineyard.
- **AI cockpit:** the model's vineyard plan and the "not bearing this run" note in the trace.

## Core loop

1. **Pick** an empty field and a training style.
2. **Establish** the block and watch the structure and NAV appear.
3. **Prune** in winter, once.
4. **Thin** to the load band, once.
5. **Read** the age tracker and the chilling meter.
6. **Plan** the later harvest years while this run builds the asset.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View profile | Shop > Perennials | - | 700 chill, year 3, cost, yield, price, windows |
| Establish block | Vineyard card > Establish | Field, acres, training system | Block and structure; cash posts |
| Prune | Vineyard card > Prune | Block | Dormant-window guarded; cost posted |
| Thin | Vineyard card > Thin | Crop load % | Load inside 110-170, once per year |
| Inspect | Vineyard card | - | Age, load, chill, history, NAV |
| Harvest | Vineyard card > Harvest | Block | "Not bearing yet" until year three |
| Sell fruit | Lot card > Sell | Lot, buyer | Fruit sold at grade when it exists |
| Remove | Vineyard card > Remove | - | Structure removed; salvage credited |

## Screens and panels

- **Profile card:** "Vineyard - 700 chill hours - bears in year 3 - $22,000/acre - 8,000 lb/acre at 80¢/lb - dormant window 345-60 - thin to 110-170%".
- **Block card:** row graphic, age tracker, chilling meter, crop-load dial, prune and thin chips, NAV line and next action.
- **Vintage timeline:** years as columns - planted, trained, first crop - with this run's position highlighted.
- **Alert card:** window open and closing notices with the action.
- **Not-bearing panel:** "Vines first crop in year 3. This block is year 1. The value this year is the asset, not the fruit."
- **Empty state:** "No vineyard yet. Establishing one is the priciest and steadiest perennial."

## Feedback and consequences

- **Before establishing:** total cost, NAV, years to bearing and the training trade-off.
- **Before prune/thin:** window status, cost and effect on the yield factor.
- **After:** ledger lines and a block history entry.
- **Warnings:** outside the dormant window, already pruned or thinned, chill hours behind, cash low.
- **Biennial note:** after a heavy harvest year in a later run, the card explains the smaller crop that follows - gently, since grape swings least.

## Progression and unlocks

- Unlocks with an orchard-capable field and cash for the establishment.
- Tutorial chain: profile -> establish -> prune -> thin -> inspect NAV.
- Later: multiple vineyard blocks, trellis styles, and a multi-year save where the first vintage lands.

## Failure and recovery

- "That field is not empty." -> "Choose another field".
- "You need $60,000 more to establish this block."
- "Pruning is only allowed in the dormant window." -> "Schedule it".
- "This block was already thinned this year." -> "View block".
- "The fruit lot is under a lien and cannot be sold." -> "Release the lien".
- A failed establishment changes nothing.

## Workers and automation

- Vineyard work binds a pruning crew and a foreman; the crew panel lists the jobs.
- Seasonal pruning priorities can be queued for the foreman.
- AI mode: the cockpit shows the model's vineyard decisions and the horizon honesty check.

## Accessibility and comfort

- The dormant window is a calendar band with text.
- The crop-load control has a numeric field and the band in words.
- The vintage timeline is keyboard-navigable and reads as "Year 1: established, no fruit".
- Chill progress has a text value.
- Reduced motion stops the vine-row animation.

## Acceptance criteria

- [ ] A student can establish and care for a vineyard without reading JSON or a tool name.
- [ ] Establishment cost, NAV and years to bearing are shown before commitment.
- [ ] The game says plainly that no grape sale is possible in one 365-day run.
- [ ] Prune and thin respect the window and once-per-year rules.
- [ ] The training system changes both cost and expected yield.
- [ ] Alerts are actionable and the block history persists.
- [ ] Removal credits salvage once and clears NAV.

## Core dependencies (out of scope)

- The yield factor curve, biennial strength, grade thresholds and chill requirement are engine math.
- NAV basis versus removal resale is a scoring detail; the UI displays the engine's numbers.
- The bearing-age gate and horizon are engine rules.
- Frost and chilling come from the weather system.
