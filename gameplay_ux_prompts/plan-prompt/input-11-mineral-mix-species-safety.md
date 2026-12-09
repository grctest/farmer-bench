# Mineral mixes and species safety - gameplay UX prompt

> Adapted from `prompts/plan-prompt/input-11-mineral-mix-species-safety.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You almost grabbed the wrong mineral bucket. The label says cattle - and your sheep are already at the trough. The game should stop your hand, explain the copper risk, and if it happens anyway, show you the sick pen and the sale hold.

## Goals

- Present the two minerals with species badges and copper content in plain language.
- Refuse the dangerous pairing by default: cattle mineral for sheep is a species mismatch, not a silent feed.
- If an override exists, make it explicit and show the copper toxicity risk and the withdrawal consequence before it is confirmed.
- Make toxicity visible: copper level, herd health, and a 28-day withdrawal countdown that blocks sales.
- Offer a clear recovery path - the sheep-correct mineral - without charging the toxicity twice.

## Where it appears

- **Guided Farm:** `Minerals` card in the feed barn; a species badge on each product; a `Copper warning` dialog at the trough; a withdrawal badge on the sheep group; a `Sale blocked` line in the sale dialog.
- **Manual:** `More tools` -> `Livestock` -> `Buy feed` / `Feed herd`; mineral selector with species scope; health panel with copper level and withdrawal.
- **AI cockpit:** a herd-health trace with the mineral chosen, the species check and the withdrawal it created.

## Core loop

1. **Notice** - the sheep group card shows `Copper low` or the trough is empty.
2. **Shop** - the mineral shelf lists `Cattle mineral` and `Sheep mineral` with species badges and copper amounts.
3. **Choose** - pick sheep mineral; the trough dialog checks the species and shows `Safe for sheep`.
4. **Feed** - confirm; the group card shows the dose and any withdrawal countdown.
5. **Sell** - the sale dialog shows the withdrawal block and its end date, or clears the animals for sale.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy mineral | Shop > Feed | Product, quantity | Posts one expense, creates a mineral lot |
| Feed mineral | Trough / herd card | Group, product, amount | Consumes the lot and applies the dose |
| Read safety check | Feed dialog | Group, product | Shows safe / mismatch with the copper limit |
| Override mismatch | Warning dialog | Confirm, reason | Only if the engine allows it; records the risk |
| View copper level | Herd health card | - | Copper status and trend |
| View withdrawal | Sale dialog | - | Days remaining and the blocked sale |
| Switch to sheep mineral | Recovery card | Confirm | Resolves the deficiency without a second toxicity charge |

## Screens and panels

- **Mineral cards:** product name, species badge (`Cattle`, `Sheep`), copper content line, price and `Feed`.
- **Trough dialog:** the selected group and product, a safety block with `Safe for sheep` or `Not for sheep - copper`, and the amount to feed.
- **Copper warning:** a full-width panel - `Cattle mineral can poison sheep. Sheep need very little copper.` - with the copper limit, the dose, `Use sheep mineral` as the primary button, and any override behind a secondary confirm.
- **Herd health card:** copper level as a gauge with a word, symptoms, and a withdrawal badge.
- **Sale block:** `Cannot sell for 18 more days - copper withdrawal`, with the end date and the reason.
- **Recovery card:** `Feed sheep mineral to correct the deficiency` with the expected effect and no repeat charge.

## Feedback and consequences

- **Before feeding:** species match, copper dose against the limit, health effect and withdrawal days.
- **On feeding:** one expense, one lot consumed, a journal line, and the health card updates.
- **After a mismatch:** the toxicity alert names the cause, the withdrawal countdown starts, and the sale dialog blocks.
- **On recovery:** the deficiency resolves, the existing withdrawal continues to run down, and no second toxicity charge is applied.
- **Warnings:** `This is cattle mineral - not for sheep`, `Withdrawal active - sale blocked`, `Copper already high - do not feed more`.

## Progression and unlocks

- Unlocks with the first sheep herd and a mineral purchase.
- Tutorial 1: read the species badge. Tutorial 2: feed the right mineral. Tutorial 3: handle a withdrawal before selling.
- Later layers: mineral plans per species, a vet visit for a toxicity case, and a `Safe feeding` badge.

## Failure and recovery

- `Cattle mineral is not for sheep.` Primary action `Choose sheep mineral`; the dangerous option is not one click away.
- `Sale blocked: 18 of 28 withdrawal days remain.` Shows the end date and offers other animals.
- `No mineral in inventory.` Offers `Buy`.
- `This group already has copper toxicity.` Blocks further cattle mineral and points to recovery.
- A rejected feed consumes no lot and posts no cost.

## Workers and automation

- Chores crew can handle mineral feeding; the crew panel shows the duty and hours.
- Automation can alert `Mineral trough empty` and `Withdrawal ends in 3 days`; feeding stays confirmed.
- In AI mode the cockpit shows the model's product choice and whether it respected the species gate.

## Accessibility and comfort

- Species is a text badge, not a colour; copper is a number with a unit and a word.
- The warning dialog traps focus on the safe choice and returns focus to the trough.
- Withdrawal is shown as days remaining and a date.
- Reduced motion keeps the gauge static.
- The mineral table has headers and readable prices.

## Player mental model and learnability

- **Prerequisites:** the student knows different species have different needs and that a sale needs healthy animals.
- **Likely misconception:** minerals are generic - a bucket is a bucket. The species badge and copper line must be on every product card, and the trough dialog must check the group before feeding.
- **First success:** feed sheep mineral to a sheep group and see `Safe for sheep` with the dose and no withdrawal.
- **Teaching order:** read the species badge, feed the right mineral, meet a copper warning, handle a withdrawal before selling.
- **Safe practice:** the trough dialog's safety block is read-only until the player sees `Safe for sheep` or `Not for sheep - copper`.

## Usability risks

- **Feeding cattle mineral to sheep** - prevention: the mismatch is refused by default and the safe choice is the primary button; recovery: `Choose sheep mineral` resolves the deficiency without a second toxicity charge.
- **Trying to sell during withdrawal** - prevention: the sale dialog shows the block and the end date; recovery: the herd card and the sale block both show days remaining so another animal group can be chosen.
- **Feeding more copper to an already toxic group** - prevention: the health card shows copper high and warns `do not feed more`; recovery: the recovery card offers sheep mineral and continues the existing countdown.

## Emotional experience and pacing

- **Before:** a near-miss - the wrong bucket in hand.
- **During:** a firm, explained stop, then a careful recovery.
- **After:** relief that the herd is safe, or an honest consequence with a path back.
- **Peak and ending:** the copper warning dialog is the peak; the sale unblocking at the end of the 28-day withdrawal is the ending.

## Juice and feedback moments

- **Copper warning** (level 1): a full-width panel stating the risk with the safe action first; reduced motion: same; sound: none.
- **Withdrawal countdown** (level 1): days and an end date on the herd card and in the sale dialog; reduced motion: same; sound: none.
- **Recovery fed** (level 2): the deficiency gauge moves toward normal while the existing withdrawal keeps running; reduced motion: instant gauge; sound: none.

## Open questions

- Should the override exist at all, and if it does, what evidence should it require?
- Is a 28-day withdrawal teachable in days, or does a calendar view make it stick?
- Does the copper gauge need symptom text, or is the word plus the limit enough?

## Acceptance criteria

- [ ] A student can explain why sheep cannot have cattle mineral.
- [ ] The species mismatch is refused or warned before any feed is consumed.
- [ ] Toxicity produces a visible health effect and a withdrawal that blocks sales.
- [ ] The withdrawal countdown is visible on both the herd and the sale dialog.
- [ ] The sheep mineral recovers the deficiency without a second toxicity charge.
- [ ] Rejections are specific and non-destructive.

## Core dependencies (out of scope)

- The copper composition, toxicity model, withdrawal days and sale gate are engine-owned.
- Whether an override is allowed at all, and what it requires, is an engine rule; the UI must not invent a vet stamp the engine does not check.
- Mineral SKU composition is catalog data.
