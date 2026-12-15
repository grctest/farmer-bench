# Variety-selection farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/56-variety-selection-farmer.md`. Focus: the Guided Farm experience of matching seed genetics to fields and destinations each season.

## Player fantasy

You are the seed chooser. Every field is a little different - soil, stone, water, history - and every market wants something slightly different. You want to feel the fit: standing at the seed board, comparing varieties on honest trade-offs, and watching a well-matched field outyield a careless one.

## Goals

- **Read the field**: soil class, compaction, stone load, lime status, water and history before choosing.
- **Rank varieties honestly**: maturity and cold-risk trade-offs, clearly marked as general guidance, not field-specific.
- **Order the right seed**: correct variety, quantity, deposit and refuge arguments, delivered before planting.
- **Plant the matched genetics**: variety identity on the stand, with machine and operator bound.
- **Stay in stewardship**: real refuge and cleanout evidence, not attestations.
- **See the payoff**: seed premium, establishment, class and stone effects, yield, grade and settlement reconciled.

## Where it appears

- **Guided Farm:** a Seed board on the Crop desk; a field-fit card; a variety comparison table; an Order drawer; a Stewardship panel; suggestion cards ("Field 5 is stony - consider a variety with stronger emergence"); journal and inbox.
- **Manual:** the observability, inputs, field-work and specialty-market tool groups - field status, variety ranking, market offers, order input, plant field, file specialty document - with pickers.
- **AI cockpit:** a variety view of calls and deltas - ranking inputs, order state, planting state, refuge and SKU gates, rejected calls with codes.

## Core loop

1. **Notice** the field-fit card: soil, stone, lime, history, and the currently planted or planned crop.
2. **Choose** a variety from the comparison table after reading the trade-offs.
3. **Confirm** the seed order: quantity, deposit, delivery date, refuge line, and cost per acre.
4. **See** the order arrive and the stand planted with the variety recorded.
5. **Plan** the stewardship evidence and the harvest comparison - this variety against the field's last year.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read field status | Crop desk > Field | Field | Soil class, compaction, stone, lime, water, history |
| Rank varieties | Seed board > Compare | Crop, remaining GDD, frost risk | Ordered list with maturity and cold-risk trade-offs |
| Read market offers | Seed board > Market | Crop | Destination prices, kept separate from the ranking |
| Order seed | Order drawer > Order | Product, quantity, variety, refuge acres | Places the order with deposit and next-morning delivery |
| Cancel an order | Order drawer > Cancel | Order | Refund preview and cancellation |
| Plant | Field card > Plant | Field, crop, seed units, variety, machine, operator | Creates the planting work order and consumes seed |
| File stewardship evidence | Stewardship panel > File | Document type, isolation record | Records refuge, isolation and cleanout evidence |
| Relicense a seed lot | Stewardship panel > Relicense | Lot | Restores a legitimate purchase at the engine quote |
| Review an order | Order drawer > Review | Variety, bags, refuge acres | Reads back the whole deal - bags and acres implied, unit price, deposit, delivery date, refuge acres, total - before Confirm; bags are a whole-number stepper bounded by stock cap and cash, and variety and field come from pickers, never typed ids |

## Screens and panels

- **Field-fit card:** soil class with its fixed ceiling, compaction, stone risk, lime age, water, last three crops - each as a chip with a word and a value.
- **Variety comparison:** rows per variety with maturity, cold risk, yield potential, seed cost per acre, and a "why this ranks" one-liner; a note that the ranking does not read your field or market.
- **Market offers strip:** destination prices shown beside, never merged into, the ranking.
- **Order drawer:** product and variety, quantity in seed units with acres implied, deposit, delivery date, refuge acres, total cost, and a pending-order list.
- **Stewardship panel:** refuge required versus planted, cleanout hours, SKU gate, documents filed, and the next required evidence.
- **Stand card after planting:** variety, population, establishment factors, and the expected-yield note.
- **Empty state:** "No seed ordered. Compare varieties, then order seed before the planting window."

## Feedback and consequences

- **Before commitment:** seed cost per acre, deposit, delivery date, refuge requirement, and the class/stone/lime modifiers that will affect the stand.
- **After commitment:** the order line ("Ordered 40 bags of variety V-12 for $3,280; deposit $820; arrives tomorrow"), the stand card ("Planted Field 3: V-12, 32,000 seeds/ac; stone risk 12%"), and the harvest comparison when it comes.
- **Warnings:** short fill, supplier strike, stock cap, refuge shortfall, unlicensed seed, soil class that caps the variety's potential.
- **Honest gaps:** when the ranking has no field input, the table says "general ranking - not adjusted for this field" rather than implying it is.
- **Never hide:** the deposit, the restocking share, or why a planting was refused (seed SKU gate, refuge, cleanout).
- **The deal before the commitment:** in the order drawer, unit price x bags, deposit, cash after and the one consequence that matters (refuge acres still owed, or the seed-SKU gate) sit above Confirm, so the button never reveals a new number.
- **Receipt in the drawer:** after Confirm the drawer keeps a receipt - variety, bags, acres implied, deposit, delivery date, refuge line and total - with the refusal line and its next action when the order failed; it stays until dismissed and the basket shows the same numbers, never only a toast.

## Progression and unlocks

- **New player:** one field, two varieties, one order - with the comparison and a simple plant.
- **Mid game:** refuge arguments, specialty documents, market offers beside the ranking.
- **Later:** multi-field matching, seed lots and relicensing, and a season-long variety trial comparison.
- **Unlock rule:** the Stewardship panel appears with the first refuge-requiring crop; relicensing appears with a saved seed lot.

## Failure and recovery

- "Not enough seed on hand for Field 3. Order arrives tomorrow." -> order button with the shortfall.
- "Refuge shortfall: 8% planted, 10% required. Plant the refuge acres or the contract gate will fail." -> refuge planner.
- "This variety is not available at the supplier this week. Alternate varieties: V-7, V-9." -> swap in the comparison.
- "Saved seed from a protected trait cannot be planted. Relicense the lot or buy certified seed." -> relicense action with the quote.
- Every rejection stays in the journal with a plain reason and the next valid action; the order inputs are kept.

## Workers and automation

- Planting is a work order bound to a machine and operator; the queue shows when it will run and what it waits on.
- Seed delivery appears as a pending order with a delivery date; the board shows it before planting.
- The plan queue stages "order -> plant -> file stewardship document".

## Accessibility and comfort

- Full keyboard path: map -> Crop desk -> seed board -> comparison row -> order drawer -> confirm; focus is trapped and restored.
- No colour-only ranking: the order number and a word (early, mid, full) carry maturity.
- Units everywhere: seeds/ac, bags, $/ac, days, %.
- The comparison table has a compact mode and a text export.
- Reduced motion stops row reordering; the new order appears at once.
- 8th-grade copy; "maturity", "refuge", "cleanout", "GDD" and "seed SKU" are explained on first use.
- At 360 px the comparison table becomes one card per variety with the same cost and maturity labels - no horizontal scroll - and the drawer's Confirm is a 44 px sticky footer target.
- Axe serious/critical clean on the seed board and the order drawer; each comparison row's accessible name reads variety, maturity and cost per acre, matching what the row shows.

## Player mental model and learnability

- **Prerequisites:** different seed varieties exist; fields differ; a seed order costs money and arrives later; some crops need refuge.
- **Likely misconception:** the highest-yielding variety is always best. The comparison must show cost, maturity risk and field fit, not only yield.
- **First success:** ordering one variety and seeing it planted with its name on the stand card.
- **Teaching order:** field fit, then comparison, then order, then planting, then stewardship, then the harvest comparison.
- **Safe practice:** practice mode; an order can be cancelled before delivery with the refund preview, and a planting can be previewed before it binds.

## Usability risks

- **The general ranking is read as field-specific** - prevention: the table labels itself "not adjusted for this field"; recovery: the field-fit card shows the local modifiers.
- **A short fill or strike is discovered at planting** - prevention: pending-order state and ETA on the board; recovery: alternate varieties or a new order.
- **Refuge is attested, not planted** - prevention: the panel counts real planted acres, not typed claims; recovery: the contract gate names the shortfall.
- **A saved-seed fine is a surprise** - prevention: the plant preview names the trait restriction and the fine; recovery: relicense or buy certified seed.
- **A disabled Order button with an invisible reason** - prevention: when the stock cap, cash or refuge blocks the order, the reason is written on the button's face and the field it concerns is marked; recovery: the suggestion names the smallest fix (cut bags, register refuge, wait for the delivery).
- **A missing market quote read as zero** - prevention: a destination with no offer shows "no offer today" with the board's refresh time, and the ranking keeps its own column; recovery: the market board reopens from the strip.

## Emotional experience and pacing

- **Before:** curiosity and a little anxiety about the season.
- **During:** deliberate comparison - trade-offs, not guesswork - then the relief of an order placed.
- **After:** anticipation while the stand emerges; pride or a lesson at harvest.
- **Peak and ending:** the peak is a matched field that outyields its neighbour; the ending is the variety trial summary. Remove the feeling of gambling: every choice has visible reasons.

## Juice and feedback moments

- **Variety ordered** (level 2): the order row locks with the delivery chip and the pending list updates; reduced motion: static row; sound: one paper sound, opt-in.
- **Stand planted** (level 2): the field tile fills with the crop colour and the variety tag appears; reduced motion: colour and tag only; sound: none.
- **Refuge met** (level 2): the stewardship row turns to met with the acre numbers; reduced motion: static row; sound: none.
- **Harvest comparison** (level 3): the variety's yield line settles against last year's; reduced motion: final lines; sound: none.

## Open questions

- Should the ranking ever take field data, or is a separate field-fit score the honest design?
- How many varieties can a student compare before the table becomes noise?
- Is the harvest comparison the right reward, or does the stand card need a mid-season readout?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The ranking is clearly labelled as general and separate from market offers.
- [ ] The order shows cost per acre, deposit, delivery date and refuge requirement before confirm.
- [ ] Planting shows the variety and the seed actually consumed on the stand card.
- [ ] Refuge and cleanout are counted from real planted acres, not caller claims.
- [ ] A saved-seed or unlicensed lot is refused with the relicense or certified-seed path.
- [ ] The order quantity is a whole-bag stepper bounded by stock cap, cash and refuge, with bags and the implied acres shown together.
- [ ] Variety and field are pickers from the farm's own lists; no SKU or id is typed by hand.
- [ ] The order drawer keeps its receipt - deposit, delivery date, total - until dismissed, and the basket shows the same numbers.
- [ ] At 360 px the comparison has no horizontal overflow and every row keeps its cost and maturity labels.
- [ ] A blocked order names its reason on the control, and axe reports no serious or critical violation on the board or the drawer.

## Core dependencies (out of scope)

- Variety traits, yield potential and maturity are catalog/engine truth.
- Soil-class yield multipliers, lime staleness, compaction and stone damage are engine models.
- Seed pricing, deposits, supplier fills and strikes are engine rules.
- Refuge and seed-SKU gates, stewardship fines and specialty settlement are engine authority.
