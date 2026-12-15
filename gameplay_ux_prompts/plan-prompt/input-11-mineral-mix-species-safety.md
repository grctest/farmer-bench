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

- The amount is a bounded stepper (unit chip, default at the label dose) and the group and product are pickers showing species, head count and copper content, never ids; the override, where it exists, is a secondary confirm that requires a typed reason.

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
- **In-dialog receipt:** a safe feed ends on a receipt with the group, product, dose, copper against the limit and any withdrawal day, with `Feed another group` beside `Done`.
- **The deal before the commitment:** the trough dialog shows the group's species, the product's species badge and copper content, the dose against the limit, the health effect and withdrawal days together; the copper limit is a published number, and an unknown level says `not measured`, not zero.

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
- At 360 px the trough dialog, the copper warning and the recovery card stack in one column with no horizontal overflow, and the safe-choice button and the override keep 44 px targets.
- Axe is clean with the copper warning open (no serious/critical); the warning panel is announced as an alert, the species badge is text in the product's accessible name, and `Use sheep mineral` matches its visible label.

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
- **The override being one tap away from the dangerous feed** - prevention: the mismatch refuses by default, the safe choice is primary and any override sits behind a secondary confirm with a reason field; recovery: cancelling the override returns to the safe feed with the group untouched.
- **An unmeasured copper level shown as fine** - prevention: a group with no test reads `copper not measured` and the dialog asks for a test before a cattle-mineral dose, never drawing a safe mid-gauge; recovery: after the test the gauge fills with a sourced value.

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
- [ ] No raw tool name, JSON, product or group id appears on the mineral surface; groups and products are chosen by name with species and copper content.
- [ ] The dose is bounded, unit-labelled and defaulted, and a copper level that has not been measured reads `not measured`, never zero or a safe mid-gauge.
- [ ] The trough dialog shows species match, copper against the limit, health effect and withdrawal days before feeding, and a safe feed ends in a receipt.
- [ ] The mismatch refuses by default with the safe choice primary and any override behind a reasoned confirm; a test names that path.
- [ ] At 360 px the warning dialog has no horizontal overflow and axe is clean with it open.

## Core dependencies (out of scope)

- The copper composition, toxicity model, withdrawal days and sale gate are engine-owned.
- Whether an override is allowed at all, and what it requires, is an engine rule; the UI must not invent a vet stamp the engine does not check.
- Mineral SKU composition is catalog data.
