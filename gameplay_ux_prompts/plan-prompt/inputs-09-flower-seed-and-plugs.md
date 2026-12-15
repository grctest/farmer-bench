# Flower seed and plugs - gameplay UX prompt

> Adapted from `prompts/plan-prompt/inputs-09-flower-seed-and-plugs.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The flower seed catalog is a candy store: plug trays of zinnias, packets of sunflower seed, and one bag that looks right but is the wrong crop. You learn to read the tag before you plant a whole field wrong - and then the flowers come up exactly as planned.

## Goals

- Offer distinct flower seed and plug SKUs, filterable and clearly labelled with crop identity and unit type.
- Show seed population and planting rate in plain language, with the cost per acre.
- Run a real order: deposit, lead time, delivery into a lot the player can inspect.
- Gate the plant order on a matching seed lot, and name any mismatch.
- Keep cut flowers, sunflower flowers and oilseed sunflower visibly distinct everywhere in the UI.

## Where it appears

- **Guided Farm:** `Flower seed & plugs` card in the Shop; a `Plan flowers` flow; a lot card in inventory; the planting wizard's `Seed lot` step; a delivery notice in the Inbox.
- **Manual:** `More tools` -> `Inputs` -> `Order seed` / `View lots`; order form with deposit and ETA; planting work-order form with lot identity.
- **AI cockpit:** a seed trace with SKU, crop identity, order, delivery and the lot the model planted.

## Core loop

1. **Plan** - decide the flower acreage from the plan or the field card.
2. **Shop** - filter the flower shelf to `Cut flowers`; compare a plug tray with a seed packet by price, unit and population.
3. **Order** - pick 2 plug trays; the review shows `$X total, deposit $Y, lead 6 days, covers 1.4 acres`.
4. **Deliver** - an Inbox notice arrives on the ETA day; the lot card shows `cut_flowers, 2 trays, identity confirmed`.
5. **Plant** - the wizard's lot picker lists the matching lot; a sunflower lot is greyed out with `wrong crop`.
6. **Harvest** - the flower lot reaches the cooler, and the seed expense sits in the season report.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Filter flower SKUs | Seed shelf | Crop, unit | Narrows to matching seed or plug products |
| Compare SKUs | Product cards | Up to 3 | Price, unit, population, cost per acre |
| Order seed | Product card | Quantity | Creates an order with deposit and ETA |
| Pay deposit | Order review | Confirm | Debits the deposit once |
| Take delivery | Inbox notice | - | Creates a uniquely identified lot |
| View lot | Inventory | Lot | Crop identity, unit, quantity, price |
| Plant | Planting wizard | Field, crop, lot | Queues the planting order after the identity check |
| Cancel order | Order card | Confirm | Shows the refund or forfeit rule and applies it |

- **Quantity field:** whole units only, min 1 and the supplier's maximum, with a stepper and a live `covers ~N acres` readout; the label names the SKU's unit (`plug trays`, `seed packets`) instead of a generic "quantity".
- **Lot picker over lot id:** the planting wizard lists enabled lots by crop identity, unit and remaining quantity; disabled lots stay listed with the reason in text (`wrong crop`, `no quantity`) and the default skips them.
- **Compare cap:** the shelf refuses a fourth selection with a visible `Compare (3 of 3)` message instead of silently dropping one.

## Screens and panels

- **Flower shelf:** cards with crop badge (`Cut flowers`, `Sunflower flowers`, `Sunflower - oilseed`), unit (`Seed packet`, `Plug tray`), price, `Seeds per unit`, `Covers N acres` and `Compare`.
- **Comparison table:** unit, population, seeds per acre, price per acre and the crop each SKU plants.
- **Order review:** quantity, subtotal, deposit percentage and amount, balance on delivery, lead time and ETA day.
- **In-transit list:** order id, crop, units, ETA, deposit paid, balance due.
- **Lot card:** lot id, crop identity badge, unit, quantity, origin SKU and price.
- **Planting wizard lot step:** only matching lots enabled; disabled rows carry `wrong crop` or `no quantity`.
- **Expense line:** seed cost in the season report with the lot it came from.

## Feedback and consequences

- **Before ordering:** total, deposit, balance, ETA and acres covered.
- **On order:** cash down by the deposit, an order card, and an ETA in the Inbox.
- **On delivery:** the lot is minted once, the balance is paid, and the Inbox notice links to it.
- **On planting:** the order names the lot and the seed is consumed once; a journal line posts the expense.
- **Warnings:** `This lot is sunflower (oilseed), not sunflower flowers`, `Order covers 1.4 acres - you planned 2`, `Delivery after the planting window`.

- **In-dialog receipt:** the order review ends in a receipt - `2 plug trays ordered - deposit $Y paid` with the balance, ETA day and acres covered; the planting wizard's receipt names the lot consumed and the acres planted.
- **Deal before commitment:** deposit, balance due, lead time, ETA and acres covered sit in the review before `Pay deposit` is enabled; the cost-per-acre line is labelled `est.` until the supplier invoice settles it.
- **Identity before money:** the crop identity badge is repeated in the review and receipt, so a mis-ordered sunflower SKU is caught before the deposit, not at planting.

## Progression and unlocks

- Unlocks with the `Cut flowers` objective.
- Tutorial 1: read the crop badge. Tutorial 2: order plugs and take delivery. Tutorial 3: match the lot at planting.
- Later layers: a per-field flower rotation, saved seed for open-pollinated varieties where the engine allows it, and a `Bloom planner` badge.

## Failure and recovery

- `No cut-flower seed in inventory.` Offers the flower shelf filtered to the crop.
- `This lot is a different crop.` Shows both identities side by side.
- `The supplier cannot fill this quantity (max N units).` Offers the maximum.
- `The order was cancelled - deposit forfeited per the terms` or refunded, whichever the engine says, shown before confirming.
- A rejected order or planting moves no cash and consumes no seed.

## Workers and automation

- Planting runs as a work order with the planter and crew; the plan queue combines the seed lot and the field.
- A saved `flower bed` template keeps crop, variety and population.
- Automation can alert `Flower seed delivered` and `Planting window opens in 3 days`.
- In AI mode the cockpit shows the SKU and lot the model chose and the identity check it passed.

## Accessibility and comfort

- Crop identity is a text badge with the full crop name, never colour alone.
- Units are spelled out (`plug tray`, `seed packet`) and population shows `seeds per unit` and `seeds per acre`.
- The lot picker announces why a row is disabled.
- Tables are keyboard-navigable; the order form traps and restores focus.
- Reduced motion keeps the shelf static.

- At 360 px the shelf cards, the comparison table and the order review stack without horizontal overflow (the table becomes labelled cards), and every `Compare` toggle and quantity stepper keeps a 44 px target.
- Axe reports no serious/critical violations on the shelf, the review and the lot picker; the lot picker's disabled rows carry their reason in the accessible name, and the focus path from the Inbox notice to the lot card returns correctly.

## Player mental model and learnability

- **Prerequisites:** the student knows flowers are planted, later cooled and sold, and that seed arrives in lots.
- **Likely misconception:** all sunflowers are the same crop. The shelf and lot cards must keep `Cut flowers`, `Sunflower flowers` and `Sunflower - oilseed` distinct in text everywhere.
- **First success:** filter the shelf to cut flowers, order two plug trays, and take delivery of one lot with `identity confirmed`.
- **Teaching order:** read the crop badge, compare a plug tray with a seed packet, order with a deposit, take delivery, match the lot at planting.
- **Safe practice:** the comparison table and the order review show price, population and acres before the deposit is paid.

## Usability risks

- **Planting a look-alike lot** - prevention: the wizard enables only matching lots and greys others with `wrong crop`; recovery: the mismatch dialog shows both identities side by side.
- **Ordering more than the plan can plant** - prevention: the review shows acres covered against planned acreage; recovery: the warning names the gap and the order can be changed before paying.
- **Losing track of a deposit** - prevention: the in-transit list shows deposit paid and balance due with the ETA; recovery: the delivery notice links to the order and the lot.
- **Reading a lot price as an acre cost** - prevention: the card always shows price per unit beside `Covers N acres` and the per-acre figure, with the per-acre number labelled `est.` until delivery; recovery: the comparison table recomputes from the actual lot quantity.
- **A greyed-out lot with an invisible reason** - prevention: every disabled row says `wrong crop` or `no quantity` in text; recovery: the mismatch view shows both crop identities side by side and links to the shelf filtered to the right crop.
- **A delivery notice that is easy to miss** - prevention: the Inbox notice is pinned until taken and the in-transit list counts down the ETA; recovery: the order card offers `Take delivery` when the ETA has passed.

## Emotional experience and pacing

- **Before:** the candy-store feeling of the flower shelf.
- **During:** careful ordering - units, population, deposit, ETA.
- **After:** anticipation until the delivery notice, then the small ritual of matching the lot at planting.
- **Peak and ending:** delivery day is the peak; the bloom at harvest closing the loop with the cooler is the ending.

## Juice and feedback moments

- **Order placed** (level 2): the order card appears and the Inbox gets an ETA; reduced motion: instant card; sound: none.
- **Delivery arrives** (level 3): the lot card is minted once with `identity confirmed`; reduced motion: instant lot card; sound: none.
- **Wrong-crop lot disabled** (level 1): the row greys with the reason text; reduced motion: same; sound: none.

## Open questions

- Is a plug tray intuitively "one unit" to a student, or should the card always translate it to acres?
- Should the three sunflower identities be renamed to remove the near-collision entirely?
- What should happen to a deposit when the planting window closes before delivery?

## Acceptance criteria

- [ ] A student can tell the three sunflower-ish SKUs apart and explain which field each plants.
- [ ] A wrong-crop lot cannot be planted, with a reason shown.
- [ ] The order shows deposit, balance, lead time and acres covered before the player pays.
- [ ] Delivery creates exactly one lot with a crop identity.
- [ ] The seed expense appears once in the season report.
- [ ] Rejections are specific and non-destructive.
- [ ] The order form uses one shell with the planting wizard, and no raw SKU id, tool name or JSON is shown where a crop identity and unit label will do.
- [ ] Quantity is a bounded whole number with the SKU's unit named, and the review shows deposit, balance, ETA and acres covered before `Pay deposit`.
- [ ] Ordering, delivery and planting each end in a receipt, and the per-acre figure is labelled `est.` until the lot settles it.
- [ ] Disabled lot rows keep their reason in text and in the accessible name; at 360 px the comparison table reflows without overflow and axe is clean for serious/critical.
- [ ] A test names "a sunflower-oilseed lot cannot be planted as sunflower flowers".

## Core dependencies (out of scope)

- The flower SKUs, populations, supplier prices, deposit percentage, lead times and seed expense are engine and catalog data.
- Lot identity and the planting gate are engine rules; the UI can only show the verdict it gets.
- Saved-seed and relicensing rules for flowers are engine rules where they exist.
- Whether plugs exist as a distinct unit is a catalog decision.
