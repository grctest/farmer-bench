# Limit orders and price provenance - gameplay UX prompt

> Adapted from `prompts/sales-prompts/12-limit-order-price-provenance-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels like a disciplined marketer: they name their price, leave the order working, and trust that the number on the board is a number the game can explain.

## Goals

- Let the player place a limit or stop order and then leave it alone: the order works until it fills, expires or is cancelled.
- Make order state unmistakable: working, partially filled, filled, expired, cancelled, rejected.
- Show the provenance of every price: what source it came from, when it was observed and whether it is provisional.
- Teach that a price is a claim with evidence, not a fact from nowhere.
- Turn a fill into a real settlement with a ticket, never a notice that leaves the lot untouched.
- Keep the player informed with a timely notification and a history they can inspect.

## Where it appears

- **Guided Farm:** the Market desk Orders panel, a working-order chip on the lot card, and fill notifications in the journal Inbox.
- **Manual:** the limit/stop order form, the orders list, and Records → Markets → Price sources.
- **AI cockpit:** a decision card showing the model placing an order, waiting, and either filling or cancelling, with the price source attached.

## Core loop

1. **Notice.** "No orders working. Corn last closed at $4.82."
2. **Plan.** The player opens a lot and chooses "sell when price reaches…" with a limit price and an expiry day.
3. **Confirm.** The order ticket previews the target net, the current price, the gap to target and what happens if it never fills.
4. **Wait.** The order appears as Working with its price, expiry and last-check time; the player can edit or cancel.
5. **Fill.** When the market reaches the price, a fill notice appears with the executed price and a settlement ticket.
6. **Review.** The Orders history shows every state change with the reason, and the price source stays inspectable.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Place a limit order | Lot card → Sell at price | lot, quantity, limit, expiry | Working order |
| Place a stop order | Lot card → Stop at price | lot, quantity, stop, expiry | Working stop with a trigger explanation |
| Edit an order | Orders panel → Edit | price, expiry | Updated order with a new preview |
| Cancel an order | Orders panel → Cancel | none | Cancelled with no cash effect |
| Read a fill | Inbox → Fill notice | none | Executed price, quantity, ticket link |
| Inspect a price | Any price → Source badge | none | Source name, as-of day, provisional flag |
| Read order history | Records → Markets → Orders | filter | Every order and state change |

- **Order ticket:** lot is a picker, quantity is bounded by the lot and unit-labelled, the limit or stop price is a bounded number defaulted to the current close with a stepper and the gap in percent, and expiry is a day picker of open market days defaulted to 30 days out.
- **Stop order:** the trigger price is bounded and the ticket shows "triggers at $X, then sells at market - the fill price can differ", so a stop is never drawn as a guaranteed price.
- **Edit an order:** the form opens prefilled from the working order, with a "price updated" line when the market moved since it was placed, and asks again before saving.

## Screens and panels

- **Order ticket.** Side, quantity, limit or stop price, expiry, current price, gap, estimated net at target, and a plain "this order does not reserve a buyer" note.
- **Orders panel.** One row per order: commodity, side, quantity, target, expiry, status chip with words, last checked, actions.
- **Fill receipt.** Executed quantity and price, fees, net, and a link to the full settlement ticket.
- **Price source badge.** A small label next to any price: "catalog", "observed close", "provisional estimate", with an as-of day and a details popover.
- **Price source drawer.** The constant id, the source name, the value, the unit, the observed day and a plain sentence about how much to trust it.
- **Empty state.** "No orders working. Place one from a lot card or the market desk."

## Feedback and consequences

- Before placing: the target price, the current price, the distance, the expiry and the "if it never fills" outcome.
- On every state change: an Inbox line and a toast with the reason ("filled at $5.02", "expired unfilled").
- A fill always creates a settlement ticket; if settlement is not available, the order cannot show as filled.
- A provisional price is never presented as an executed price; it carries the word "estimate" wherever it appears.
- If the market has no fill mechanism, the orders panel says "orders are recorded but not filled in this run" instead of leaving a mysterious working order forever.
- In-dialog receipt after placing or editing: side, quantity, target, expiry and the source of the current price, with the "if it never fills" outcome repeated, plus `Do another`; the Orders panel gains the row on the same screen.
- Deal before commitment: the ticket shows current price with its source badge, the gap to target, the estimated net at target and the no-buyer-reserved note together - a fill notice later must quote the same source it previewed.

## Progression and unlocks

- First sale: spot only.
- After the first spot sale: limit orders with a tutorial on "the price comes to you".
- After the first working order: stop orders and order editing.
- After the first fill: the provenance drawer and the order history.
- Later: automation rules built on the same order types.

## Failure and recovery

- **Order rejected:** a plain reason ("this lot sells by the bunch; limit orders accept bushels") and the valid alternative.
- **Order never fills:** the expiry is visible, and the player can extend, reprice or cancel.
- **Stale price source:** the badge turns to "stale", the order ticket shows it, and the player can refresh.
- **No fill engine:** an honest status and a link to the spot sale, never a fake fill.
- **Duplicate order:** a warning with "keep one" and "cancel both" choices.

## Workers and automation

- Working orders are checked by the market each evening; the plan queue shows an order as waiting, not as occupying a worker.
- Automation rules can place or cancel orders inside player-set bounds, with a summary and a log.
- A marketing duty can review working orders and surface a daily digest.

## Accessibility and comfort

- Status is always a word plus a shape/icon, never color alone.
- Order tables are keyboard navigable with explicit row actions.
- Prices show units and the source in the same line.
- Notifications are also available as a static Inbox list; no information lives only in a toast.
- Reduced motion disables the fill flash.
- Keyboard path: lot card → order ticket → price and expiry → Review → receipt, with the orders table row actions reachable by Enter and Escape closing the source drawer with focus returning to the badge.
- At 360 px the orders table becomes a labelled card per order and the source drawer a bottom sheet with no horizontal overflow, steppers keep 44 px targets, and axe is clean for serious/critical; status chips are read as words, not only shape.

## Player mental model and learnability

- **Prerequisites:** the student has sold a lot at spot and understands a price can be reached later.
- **Likely misconception:** a working order reserves a buyer, or any price on the board is authoritative. The order ticket must say it does not reserve a buyer, and every price needs a source badge.
- **First success:** place one limit order, watch it sit Working with its expiry, then read the fill receipt with the executed price and source.
- **Teaching order:** spot sale, limit order, order states, price provenance, then stop orders and editing.
- **Safe practice:** orders can be cancelled with no cash effect, and the ticket previews the target net and the "if it never fills" outcome.

## Usability risks

- **Confusing a working order with a completed sale** - prevention: the status chip uses words and the lot stays in inventory until a fill ticket exists; recovery: the order history shows every state change with a reason.
- **Treating a provisional price as executed** - prevention: the badge says "provisional estimate" wherever the price appears; recovery: the source drawer names the register and the as-of day.
- **Leaving an order stranded past expiry** - prevention: expiry is visible and warned; recovery: extend, reprice or cancel from the orders panel.
- **A price with no source read as authoritative** - prevention: every price carries a badge, and a missing register entry says "source unknown - treat as estimate" instead of nothing; recovery: the drawer names the register and as-of day, or says it cannot.
- **A stop order read as a guaranteed fill price** - prevention: the ticket says the stop triggers a market sale and the fill can differ, with slippage shown as an estimate; recovery: the fill receipt shows the executed price beside the trigger.
- **A working order mistaken for a sale with the lot already gone** - prevention: the lot stays in Holdings with a "working order" chip until a fill ticket exists, and the orders panel says no buyer is reserved; recovery: the history shows each state change with its reason.

## Emotional experience and pacing

- **Before:** discipline - naming a price and meaning it.
- **During:** patience; the waiting order should feel alive but quiet.
- **After:** trust - the fill is a real settlement, or the unfilled order is honest about why.
- **Peak and ending:** the fill notice is the peak; the order history as a clean record is the ending.

## Juice and feedback moments

- **Order placed** (level 1): the row appears Working with the target and expiry; reduced motion: same; sound: none.
- **Fill** (level 3): the receipt reveals the executed price and net; reduced motion: final receipt; sound: one bell, opt-in.
- **Price source badge** (level 1): the badge expands to the drawer with source and as-of day; reduced motion: same; sound: none.

## Open questions

- Do students set the limit too far from the market and then forget the order?
- Is a "no fill engine" state acceptable, or should limits be hidden until fills exist?
- Would a fill-probability hint teach better order pricing, or read as a promise?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every price displays its source and as-of day on request.
- [ ] A provisional estimate is labeled everywhere it appears.
- [ ] An order's full lifecycle is visible, with a reason for every state change.
- [ ] A fill produces a real settlement ticket with itemized fees and net.
- [ ] If fills are not implemented, the UI says so and never shows a fake fill.
- [ ] The same seed produces the same closes and the same fill outcomes.
- [ ] No raw tool name, JSON, register id or lot id appears on the ticket or orders panel; each price reads with its source name and as-of day.
- [ ] The ticket shows the current price with its source, the gap, the estimated net and the "if it never fills" outcome before commitment.
- [ ] Quantity, target price and expiry are bounded, unit-labelled and defaulted, and a stop order states that its fill price can differ from the trigger.
- [ ] A fill ends in an in-dialog receipt linked to the full settlement ticket, and a working order never removes the lot from Holdings.
- [ ] At 360 px the orders panel and source drawer have no horizontal overflow and axe is clean for serious/critical.

## Core dependencies (out of scope)

- The fill engine that matches resting orders against the daily close and settles them.
- Catalog provenance for base prices and the register entries behind the source badges.
- Whether the provisional register actually feeds a quoted price; the badge must reflect the real source.
- Market close recording and order persistence across days.
