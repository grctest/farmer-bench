# Seed-supply and refuge farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/64-seed-supply-refuge-farmer.md`. Focus: the Guided Farm experience of never being short of seed and never breaching trait stewardship.

## Player fantasy

You are the farm's buyer, and planting day cannot wait on a maybe. You want to feel the supply desk: reading the market, ordering early with a deposit, absorbing a supplier strike without a panic, and knowing that every bag in the shed is licensed, tested and compliant. Being prepared is the reward.

## Goals

- **Know the supply**: stock on hand, incoming orders, quotes, supplier tiers, ETAs, shocks and shortages.
- **Order early**: place seed orders with deposits, within stock caps, and cancel cleanly when plans change.
- **Meet refuge rules**: acreage evidence at order time and at planting, with shortfall codes that tell you what to do.
- **Survive shocks**: price spikes, strikes and rationing handled with alternates and retries, never duplicate orders.
- **Keep stewardship**: saved seed, trait licenses, germination tests and relicense actions in one place.
- **See the cost of supply**: early versus late, short versus full, cancelled versus compliant - through the season to NAV.

## Where it appears

- **Guided Farm:** a Supply desk with a Seed shelf; a Market board; an Order basket; a Refuge tracker; a Stewardship card; suggestion cards ("Supplier strike: seed ETA moved 3 days - alternate available"); journal and inbox.
- **Manual:** the inputs and markets tool groups - input market, observation, order input, cancel input order, relicense seed - with product, supplier, variety and lot pickers.
- **AI cockpit:** a supply view of calls and deltas - quotes, orders, fills, ETA changes, refuge state, stewardship state, rejected calls with codes.

## Core loop

1. **Notice** the supply card: seed on hand, incoming, quote changes, strike badges, refuge status, lots nearing expiry.
2. **Choose** order, cancel, relicense, or plant with the seed you have.
3. **Confirm** after a preview: quantity, unit price, deposit, delivery date, refuge acres, and total.
4. **See** the order arrive, the inventory update, and the journal note any shock or short fill.
5. **Plan** the next order and the planting date on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read input market | Supply desk > Market board | Crop/product | Quotes, supplier tiers, stock, ETA |
| Read inventory | Supply desk > Seed shelf | - | On hand by product, variety and lot; incoming |
| Order seed | Order basket > Order | Product, quantity, supplier, variety, refuge acres | Places the order with deposit and delivery |
| Cancel an order | Order basket > Cancel | Order | Refund preview, restocking share, cancellation |
| Register refuge | Refuge tracker > Register | Acres, total acres | Persists refuge evidence for the gate |
| Relicense a seed lot | Stewardship card > Relicense | Lot | Engine quote for a legitimate purchase |
| Plant | Field card > Plant | Field, crop, seed units, variety, machine, operator | Consumes seed once when the pass binds |
| Review an order | Order basket > Review | Product, supplier, variety, bags, refuge acres | Reads back unit price, deposit, delivery date, refuge acres required versus registered, stock cap remaining and total; bags are a whole-number stepper bounded by the cap and cash, and product, supplier, variety and lot are pickers, never typed ids |

## Screens and panels

- **Supply header:** cash committed to deposits, bags incoming, days to planting, shortage badge, refuge chip, stewardship chip.
- **Market board:** per product - quote today, trend arrow, supplier tier, stock band, shock badge with remaining days, ETA if rationed.
- **Seed shelf:** lot rows with product, variety, quantity, germ test date, trait license state, and a use-by note.
- **Order basket:** pending orders with fill state (ordered, partial, delivered), deposit, and a cancel action.
- **Refuge tracker:** required share, registered acres, planted acres, shortfall and the code with advice.
- **Stewardship card:** saved seed flagged, licensed traits, germ tests, and the relicense action with its quote.
- **Empty state:** "No seed in the shed. Open the market board to order before planting."

## Feedback and consequences

- **Before commitment:** unit price and macro adjustment, deposit, delivery date, stock cap warning, refuge requirement, and total cost.
- **After commitment:** the order line ("Ordered 60 bags of corn seed; deposit $1,200; arrives in 1 day"), the shock note, and the inventory delta on delivery.
- **Warnings:** supplier strike, price shock, rationing, cap reached, refuge shortfall, unlicensed or untested seed, planting date locked.
- **Honest limits:** a rationed quantity is an estimate until the delivery is filled; the order row says "rationed - final fill at delivery".
- **Never hide:** the deposit, the restocking share on cancellation, or why a planting was refused.
- **Receipt in the dialog:** after ordering, the basket keeps the order row's receipt - product, variety, bags, unit price, deposit, delivery date, refuge line and total - until dismissed, with the shock note if the ETA moved; a partial fill's receipt says "rationed - final fill at delivery".
- **The deal before the commitment:** unit price, deposit, total, delivery date and the refuge shortfall (if any) share one block above Confirm; a rationed quantity is labelled an estimate until delivery.

## Progression and unlocks

- **New player:** one product, one order, one planting.
- **Mid game:** refuge registration, cancellation, a supplier shock.
- **Later:** multiple lots with germ tests and licenses, rationing across products, and a full-season supply plan.
- **Unlock rule:** the refuge tracker appears with the first refuge-requiring crop; the stewardship card appears once a seed lot exists.

## Failure and recovery

- "Refuge shortfall: 6% registered, 10% required. The order will not pass the gate." -> refuge registration form with the acres needed.
- "Supplier strike: delivery moved from day 12 to day 18. Planting on day 15 is at risk." -> alternate supplier or variety.
- "Stock cap reached for corn seed. On hand plus incoming is at the limit." -> show the numbers and the plant-first option.
- "This lot is saved seed with a protected trait. Relicense or replace it." -> relicense action with quote.
- Every rejection stays in the journal with the reason and the next valid action; the basket is kept.

## Workers and automation

- Seed delivery and planting are work orders; the queue shows the delivery day and the planting binding.
- The plan queue stages "order -> deliver -> plant" and shows which step is waiting.
- No automation hides the manual order or plant action.

## Accessibility and comfort

- Full keyboard path: map -> Supply desk -> market row -> order basket -> confirm; focus is trapped and restored.
- No colour-only shock or shortfall: each badge has a word and an icon.
- Units everywhere: bags, seeds/ac, acres, %, $ - tabular figures.
- The market board has a table mode; the refuge tracker has a text summary.
- Reduced motion stops the price tick animation; the arrow and number remain.
- 8th-grade copy; "refuge", "stewardship", "germ test", "rationing" and "trait license" are explained on first use.
- At 360 px the order basket stacks price, deposit and cancel as full-width lines with no horizontal scroll, and the cancel and confirm buttons meet 44 px.
- Axe serious/critical clean on the Supply desk and the order basket; the refuge chip's accessible name reads "refuge 6% registered, 10% required - short", matching the visible chip.

## Player mental model and learnability

- **Prerequisites:** seed costs money, arrives later, can run out, and some seed has legal conditions.
- **Likely misconception:** ordering once is enough. The desk must show incoming versus on hand, and the refuge gate must explain that evidence is required at order and at planting.
- **First success:** an order that arrives before planting day and plants without a refusal.
- **Teaching order:** read supply, order, plant, refuge, stewardship, then shocks.
- **Safe practice:** practice mode; an order can be cancelled with its refund preview, and a planting can be previewed before it binds.

## Usability risks

- **A partial fill is read as a full delivery** - prevention: the order row shows ordered versus delivered; recovery: a shortfall badge links to the planting risk.
- **A shock is assumed permanent** - prevention: the shock badge shows remaining days; recovery: the trend view shows reversion.
- **Refuge is typed once and trusted forever** - prevention: the tracker shows registered versus actually planted; recovery: the gate names the shortfall and the acres needed.
- **A deposit is forgotten in the cash plan** - prevention: the header shows cash committed to deposits; recovery: the order basket lists each deposit.
- **A disabled Order with no visible reason** - prevention: when the cap, cash or refuge blocks an order, the reason is written on the button with the number that blocks it; recovery: the button offers the smallest fix (reduce bags, register refuge).
- **A missing lot quantity read as zero** - prevention: a lot without a published count shows "count pending" with its last update, never 0 bags; recovery: the next delivery updates the shelf.

## Emotional experience and pacing

- **Before:** responsible planning - the season starts with a market and a shed.
- **During:** the alert calm of a buyer working quotes and ETAs, with a spike of tension at a strike.
- **After:** relief when the seed arrives and the field is planted; satisfaction when refuge passes without a scramble.
- **Peak and ending:** the peak is planting on time with no shortage; the ending is the season supply ledger. Remove hoarding anxiety: caps and buffer limits are shown as honest constraints.

## Juice and feedback moments

- **Seed arrives** (level 2): the shelf row fills to the delivered quantity and the incoming badge clears; reduced motion: final numbers; sound: none.
- **Refuge passes** (level 2): the tracker turns to met with the acre numbers; reduced motion: static state; sound: none.
- **Supplier shock** (level 1): the market row shows the strike badge and the ETA change with an arrow; reduced motion: static badge; sound: none.
- **Planting on time** (level 3): the stand card and the supply ledger settle together at the end of the order cycle; reduced motion: final cards; sound: none.

## Open questions

- Is refuge best taught at order time or at planting - or both with the same code?
- Should stock caps be visible from the start or discovered when reached?
- Does the deposit mechanic teach cash planning or add friction for beginners?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] On-hand and incoming seed are shown separately before any order.
- [ ] The order preview shows unit price, deposit, delivery date and refuge requirement.
- [ ] A partial fill is shown as partial, with the planting risk it creates.
- [ ] Refuge evidence is tracked at order and at planting, with the shortfall code and advice.
- [ ] A saved-seed or unlicensed lot is refused with the relicense path and quote.
- [ ] Shock badges show remaining days and an alternate path.
- [ ] The order form uses pickers for product, supplier, variety and lot, and a whole-bag stepper bounded by cap and cash.
- [ ] The order receipt - unit price, deposit, delivery date, refuge line, total - stays in the basket until dismissed.
- [ ] A missing lot quantity shows "count pending", never zero.
- [ ] At 360 px the basket has no horizontal overflow, and axe reports no serious or critical violation on the desk or basket.

## Core dependencies (out of scope)

- Supplier pricing, macro adjustment, shocks, strikes and rationing are engine models.
- Stock caps, deposits and delivery timing are engine rules.
- Refuge percentage, stewardship audit and trait-license gates are engine authority.
- Seed inventory consumption at work-order binding and NAV treatment are engine truth.
