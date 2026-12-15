# Input bulk-buyer farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/65-input-bulk-buyer-farmer.md`. Focus: the Guided Farm experience of reading prices, filling tanks and sheds, and riding out supply shocks over a full season.

## Player fantasy

You are the buyer with the long view. While other farmers pay whatever the pump says, you watch the macro signal, wait for the tier break, and fill the yard tank before the rush. The satisfaction is quiet and numerical: a shed that is full at the right price, a work window that never waits for a delivery, and a margin you earned by timing rather than luck.

## Goals

- **Read the market**: current quotes, their base price, macro coupling, supplier tier and any active shock, in one honest number.
- **Fill the yard**: stock the diesel tank within its 2,000 L capacity, understand bulk tiers and the delivery fee, and keep machines above their reserve.
- **Stock the shed**: order fertilizer and chemicals in bulk within stock caps, with partial fills and prepaid terms shown.
- **Bridge shocks**: use inventory when prices spike or supply is rationed, without double-ordering.
- **Respect cash**: see what a purchase does to cash, payables and carrying cost before confirming.
- **Learn the strategy**: compare bulk, just-in-time, shocked and overbought years on one screen.

## Where it appears

- **Guided Farm:** a Market desk with an Inputs tab; a fuel board; a yard tank gauge; a machine tank list; an input catalog; an order dialog; a delivery queue; a shock banner; a cash strip with payables; a season comparison; suggestion cards and journal/inbox lines.
- **Manual:** the input, fuel and machinery-logistics tool group with entity pickers and schema-driven forms - brief here.
- **AI cockpit:** a procurement view of quote reads, order calls and rejected order codes - brief here.

## Core loop

1. **Notice** the market board: the quote, its components, the yard gauge, incoming deliveries, stock on hand and any shock warning.
2. **Choose** to refuel the yard, fill a machine, order fertilizer or chemical, or wait.
3. **Confirm** after a preview that names unit price, tier discount, delivery fee, total cost, stock after and the cash impact.
4. **See** the order in the delivery queue, the cash or prepaid line posted, and the stock arrive on its day.
5. **Plan** the next purchase around a work window or a shock, with the season comparison as the long view.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the market | Market desk > Inputs | Input or fuel | Quote with base, macro, tier and shock components, plus stock and tank state |
| Refuel the yard | Market desk > Fuel > Yard | Litres | Diesel delivered to the yard tank within its 2,000 L capacity |
| Fill a machine | Market desk > Fuel > Machine | Machine, litres | Fuel into a machine tank within its capacity and reserve |
| Order input | Market desk > Inputs > Order | Input, quantity | A bulk order with discounts, stock cap, partial fill and delivery date |
| Review deliveries | Market desk > Deliveries | - | Scheduled, in transit and delivered orders with their cash state |
| Review cash | Market desk > Cash strip | - | Cash, payables, operating line and any carrying cost |
| Compare strategies | Season desk > Input comparison | Season | Bulk, just-in-time, shocked and overbought outcomes in cash and NAV |
| Review an order | Order dialog > Review | Input, quantity, prepaid or cash | Reads back tier steps (500 L, 1,000 L), unit price with its components, discount, delivery fee, stock after, cap remaining, total and cash after; quantity is a whole-unit stepper bounded by the cap and cash, and the input is a picker from the catalog |

## Screens and panels

- **Market board (always visible):** one row per input with the current quote, a small trend arrow, the tier break and the shock badge if any.
- **Yard tank gauge:** litres, capacity (2,000 L) and incoming litres, with a "fill to" control that stops at the safe maximum; a yard reserve floor appears only if the engine enforces one.
- **Machine tank list:** machine name, litres, capacity, burn rate and hours to empty; a machine with no tank is labelled "no fuel tank" rather than silently exempt.
- **Order dialog:** quantity with tier steps (500 L, 1,000 L), unit price, discount, delivery fee, stock after, prepaid or cash, and the cap remaining.
- **Delivery queue:** order rows with ETA, quantity, partial-fill state and the cash already posted; a duplicate order is visibly merged, not doubled.
- **Shock banner:** the shock kind, the price multiplier, the rationing limit and the remaining window, with the inventory that covers it.
- **Cash strip:** cash, payables due, operating-line interest and carrying cost, each with a date.
- **Season comparison:** four strategy columns with input cost, work completed, cash and NAV.
- **Empty state:** "No inputs on hand. The catalog shows today's quote - buy a small lot or wait for a tier break."

## Feedback and consequences

- **Before commitment:** unit price with components, tier discount, delivery fee, total, stock after, cash after, and the reserve or cap that limits the order.
- **After commitment:** the cash or prepaid line posts, the delivery enters the queue, and the stock appears on arrival with a journal line.
- **Warnings:** yard below its floor (if one is enforced), a machine below reserve, stock at cap, shock active, rationing, a delivery already scheduled, and a cash shortfall.
- **Never hide:** the delivery fee inside the per-litre price, a partial fill, the difference between a quote and a settled purchase, or a shock that changed the price since the board was read.
- **Receipt in the dialog:** after confirming, the dialog keeps the order receipt - input, quantity, unit price and tier, delivery fee, total, cash or prepaid line, delivery date - until dismissed, with "view delivery" as the next step; a rationed order's receipt states the accepted percentage.
- **The deal before the commitment:** the per-litre price with its components, delivery fee, total and cash after share one block above Confirm, on the same basis as the gauge and the work-order cost.

## Progression and unlocks

- **New player:** one input and the yard pump; "Read the quote" -> "Buy a small lot" -> "Use it in a work order".
- **Mid game:** tier breaks, fertilizer and chemical bulk orders, delivery planning.
- **Later:** shock cover, cash discipline, and the four-strategy comparison across a full year.

## Failure and recovery

- "The yard tank has room for 1,400 L, not 2,000." -> The fill slider stops at the safe maximum and shows why.
- "This order exceeds the fertilizer stock cap." -> Reduce the quantity; the cap remaining is shown.
- "Rationing limits this order to 60% of the requested litres." -> Accept the partial fill or wait.
- "The delivery is already scheduled. This order would duplicate it." -> Link to the existing delivery.
- "Not enough cash for this order. Short by $1,250." -> Reduce the lot or use the operating line if available.
- Every rejection stays in the journal with a plain code and the next valid action.

## Workers and automation

- Deliveries are work orders: the queue shows the driver, the load and the arrival day; the market desk shows scheduled, in transit and settled.
- A yard refuel is a quick owner task; a machine fill can be assigned to the operator.
- No auto-buy: the game may suggest a tier break, but the player always confirms the purchase.

## Accessibility and comfort

- Full keyboard path: map -> Market desk -> input row -> order dialog -> confirm; focus is trapped and restored.
- Price moves carry an arrow and a word, never color alone; shock and cap states have icons.
- Units always: L, $/L, t, $/t, %, with tabular figures for money and quantities.
- The trend chart has a text summary and a data-table toggle.
- Reduced motion removes the ticker animation; the settled quote remains. Sound is opt-in.
- 8th-grade copy; "macro", "tier", "rationing" and "carrying cost" are explained on first use.
- At 360 px the order dialog stacks quantity, tier and total without horizontal scroll, the fill slider keeps a text field beside it, and Confirm is a 44 px sticky target.
- Axe serious/critical clean on the Market desk and the order dialog; the yard gauge's accessible name reads "yard tank 1,400 of 2,000 L, 40 L arriving", matching the visible numbers.

## Player mental model and learnability

- **Prerequisites:** the student knows prices move, that inputs are used up by work, and that storage has limits.
- **Likely misconception:** that buying cheap is always winning. Overbuying ties up cash, hits caps, and can lose to a carrying cost; the season comparison must show it.
- **First success:** buying across a tier break and seeing the per-litre price drop on the receipt.
- **Teaching order:** read a quote -> fill the yard -> order a bulk input -> survive a shock -> read the cash strip -> compare strategies.
- **Safe practice:** practice mode with a small tank and cap; every order is previewed; no purchase is irreversible once delivered, but the preview is the safeguard.

## Usability risks

- **The pump price is compared with a delivered price** - prevention: every price names its basis (pump, delivered, per-litre in a work order) and the same basis reconciles across the gauge, the dialog and the cost; recovery: a basis toggle on the board.
- **A stale quote is used to buy** - prevention: the board marks a quote's age and refreshes before an order; recovery: the dialog shows the current quote.
- **A partial fill is read as a full order** - prevention: the delivery row states "60% filled" and the cash posted; recovery: reorder the remainder at the current price.
- **A shock is assumed permanent** - prevention: the banner shows the remaining window and the inventory cover; recovery: the trend view shows the reversion.
- **A disabled Order with no visible reason** - prevention: when the cap, cash or a duplicate delivery blocks the order, the reason is written on the button with the number that blocks it; recovery: the button links to the existing delivery or the cap remaining.
- **A missing machine burn rate read as no fuel use** - prevention: a machine without a published burn rate shows "burn rate not published", not 0 hours to empty; recovery: the machine log lists its last fill.

## Emotional experience and pacing

- **Before:** anticipation and a little greed - the market is a puzzle.
- **During:** focused arithmetic - comparing tiers, caps and cash.
- **After:** satisfaction when a fill lands cheap; discipline when the right move was to wait.
- **Peak and ending:** the peak is a full shed bought below the season average; the ending is the input comparison. Remove the fear of missing out: a missed tier is a lesson, not a loss state.

## Juice and feedback moments

- **Order confirmed** (level 2): the quantity rolls into the delivery queue and the total settles on its final number; reduced motion: static rows; sound: a soft ledger stamp, opt-in.
- **Delivery arrives** (level 2): the tank gauge or stock row rises to the delivered amount; reduced motion: final level; sound: a quiet pump stop, opt-in.
- **Tier break reached** (level 1): the tier row highlights with the new unit price; reduced motion: static highlight; sound: none.
- **Shock passes** (level 3): the banner closes and the season comparison records what the inventory saved; reduced motion: final card; sound: a low, clearing tone, opt-in.

## Open questions

- Can a student feel a macro signal without an economics lesson, or does the trend arrow need a short story?
- Is carrying cost a good teacher, or does it make bulk buying feel pointless?
- Should the pump premium be a real trap or only a convenience?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every fuel price names its basis and the same basis reconciles across gauge, order and work-order cost.
- [ ] The yard gauge shows capacity, incoming litres and any enforced reserve floor together.
- [ ] An order shows tier discount, delivery fee, stock after and the cap remaining.
- [ ] A partial fill or rationed order is labelled and its cash reconciled.
- [ ] A delivery posts once and the stock matches the order.
- [ ] A shock shows its window, multiplier and the inventory that covers it.
- [ ] Any value the engine does not publish - a future quote, a shock end date - shows an honest unavailable state.
- [ ] The order form uses a whole-unit stepper bounded by stock cap and cash, with the input chosen from the catalog picker.
- [ ] The order receipt - quantity, unit price, fee, total, cash line, delivery date - stays in the dialog until dismissed.
- [ ] A missing burn rate shows "not published", never zero use.
- [ ] At 360 px the order dialog has no horizontal overflow, and axe reports no serious or critical violation on the desk or dialog.

## Core dependencies (out of scope)

- Macro price coupling, supplier tiers, shock generation, rationing and fuel discount tiers are engine models; the UI displays their outputs.
- Tank capacity, reserve, stock caps, delivery scheduling and prepaid conversion are engine rules.
- Cash, payables, credit interest, carrying cost and NAV are engine authority.
- If the engine does not publish a future input quote or the remaining shock window, the UI shows an honest unavailable state rather than a UI forecast.
