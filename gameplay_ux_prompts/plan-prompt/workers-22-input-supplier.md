# Input supplier counterparty - gameplay UX prompt

> Adapted from `prompts/plan-prompt/workers-22-input-supplier.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The seed-and-fertilizer supplier knows your farm by name. A trusted customer gets first pick when stock is tight, friendlier service terms and a heads-up before a price spike; a flaky one gets partial fills, a restocking fee and the cold shoulder. You want to feel like a real business partner, not a vending machine.

## Goals

- Make the supplier a named relationship the player can see and reason about, not hidden state.
- Let the player quote, compare and order inputs with the full price story before committing.
- Show plainly how standing changes availability, price and terms - and what moves standing up or down.
- Make prepayment, delivery timing, partial fills, supply shocks and substitutes legible.
- Keep every order cancellable, recoverable and posted exactly once.
- Teach the economics: bulk tier versus cash on hand versus trust.

## Where it appears

- **Guided Farm:** Shop -> Inputs tab; supplier card; order dialog; delivery chip; Inbox; Journal; a Relationships section in Holdings.
- **Manual:** `order_input` form with quote readout; cancel-order action; supplier standing record in the Records directory; the prepaid-expense ledger line.
- **AI cockpit:** a trace of quote -> order -> partial fill or strike -> delivery -> settlement -> standing change, with every number inspectable.

## Core loop

1. **Notice** a need: seed for a planned field, feed for animals, gloves for a crew.
2. **Open** Shop -> Inputs and read the supplier card: standing band, availability, service fee, any active shock.
3. **Configure** the order; the quote explains each price line and the bulk tier.
4. **Confirm:** cash due, delivery day, partial-fill risk, and the standing note.
5. **Track** delivery in the Inbox or delivery chip; seed cannot be planted before it arrives.
6. **See** standing update after settlement, and watch the next quote reflect it.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Browse inputs | Shop -> Inputs | Category, product | Catalog list with unit, price and stock |
| Request quote | Product card "Get quote" | Quantity | Itemized quote; no cash moves |
| Adjust quantity | Quote panel stepper | Units | Bulk tier and totals refresh |
| Place order | Quote panel "Order" | Quantity, payment | Prepaid order; delivery scheduled |
| Track delivery | Delivery chip / Inbox | Order id | ETA, in transit, delivered |
| Cancel order | Delivery chip "Cancel" | Confirmation | Refund minus restocking fee; standing may drop |
| View standing | Supplier card "Details" | - | Band, history, what moves it |
| Read a shock | Supplier card banner | - | Rationing, substitutes, affected products |
| Set quantity | Quote panel stepper | Whole units, min 1, max = today's allocatable share; default = the field's seed need | Tier and totals refresh; hitting the cap says why |
| Pick product or order | Shop -> Inputs / delivery chip | Catalog and order pickers with human labels and unit chips | No product or order id is ever typed |

## Screens and panels

- **Supplier card:** name, monogram or portrait, standing band as word + icon + value, a "why this matters" sentence, an availability meter ("about 80 of 100 units allocatable"), service fee, an active-shock banner, and recent history.
- **Quote panel:** unit price, base price, market-index line, shock line, standing line, bulk-discount line and total; quantity cap; on hand and in transit; earliest delivery day. A note says when a seeded price or strike outcome can still change the final order.
- **Order confirmation dialog:** cash due, cash after purchase, delivery day, partial-fill possibility, and what cancelling would do to standing.
- **Delivery tracker:** ordered -> in transit -> arriving today -> delivered; a partial fill shows filled versus unavailable units.
- **Standing drawer:** the band scale, recent events ("order settled +1", "order cancelled -1"), what raises or lowers standing, and recovery tips.
- **Empty states:** "New supplier - neutral terms", "No active shortage", "No orders yet".

## Feedback and consequences

- **Before commitment:** itemized quote, delivery ETA, cash after purchase, partial-fill risk, and the standing consequence of cancelling.
- **After:** an Inbox line ("120 bags of seed arrived - $X posted"), a Journal line, and the delivery chip clears.
- **Standing:** a settled order nudges it up, a cancellation docks it once; a band change is announced in a sentence, never silently.
- **Shortage:** "The supplier is rationing fertilizer. Your order may be partially filled. Substitutes: ...".
- **Strike:** "The supplier's crew is on strike - this order cannot ship. Try again tomorrow or choose another product."
- **Price shock:** "Fertilizer prices jumped this week" attached to the affected quote line.
- **Money:** one ledger line per order, one refund per cancellation; cancelling twice cannot mint cash.
- **The deal before commitment:** the order dialog states cash before -> cash after, the delivery day, the round cost if ordering consumes a round, and the one risk that matters (partial fill); market-index, shock and standing lines that can still move are labelled "estimate", never settled.
- **In-dialog receipt:** Order ends on a sealed receipt inside the dialog - units, total paid, delivery day, standing note - with "Order another" and "Done"; the Inbox and Journal lines are in addition, never instead.

## Progression and unlocks

- Appears at the first seed or feed purchase.
- First guided order: buy seed -> wait for delivery -> plant.
- Later layers: planning bulk tiers, rebuilding standing after a cancellation, reading a shortage, picking substitutes, pre-buying before a seasonal peak, and comparing suppliers.
- Standing history accumulates into a multi-season relationship record.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| Not enough cash | "You need $X more. Sell grain or reduce the quantity." | Quantity slider stays live |
| Stock out | "No stock today. Next delivery day N. Substitutes: ..." | Wait, substitute, or reduce |
| Partial fill | "Only 60 of 100 units are available; 60 ship now." | Accept the fill or reduce the order |
| Supplier strike | "Deliveries are halted by a strike." | Retry tomorrow or pick another product |
| Cancelled order | "Order cancelled. Refund $Y after a $Z restocking fee. Supplier standing -1." | Reorder when ready |
| Low standing | "The supplier is limiting you to a share of your order. Settle a few orders to rebuild trust." | Small reliable orders |
| Planting before delivery | "Seed arrives on day N; you cannot plant before then." | Adjust the field plan |
| Stale quote | "Prices changed. Review the new quote." | Re-quote |

Every rejection is non-destructive, names the next valid action, and never double-charges.

## Workers and automation

- The supplier is a counterparty, not a hireable worker: it belongs in a Relationships view with standing, not in the crew roster.
- Delivery is a scheduled commitment; the player manages timing and cash, not trucks.
- A "repeat last order" shortcut still requires a fresh quote and confirmation.
- Auto-reorder is a standing rule only if the engine supports it; otherwise it stays out of scope.
- In AI mode the agent may reorder from a plan, but every irreversible purchase appears in the trace and the Journal.

## Accessibility and comfort

- Standing uses word + icon + number, never color alone.
- Money carries `$`; quantities carry units (bags, gallons, tons).
- Quote lines are a readable table or definition list with a text total, not a chart.
- Full keyboard path from Shop to confirm; focus is trapped in the order dialog; Escape cancels.
- Delivery and standing changes are announced in a live region.
- Reduced motion removes truck animation; the ETA text remains.
- Plain-language mode explains "service fee" as "a small charge based on how much the supplier trusts you".
- 360 px: quote lines and the order dialog stack to one column with no horizontal overflow; stepper, Order and Cancel keep 44 px targets.
- Axe clean (no serious/critical) on the supplier card and with the order dialog open; each control's accessible name matches its visible label ("Order 25 bags of corn seed"), not an internal order id.

## Player mental model and learnability

- **Prerequisites:** the student has ordered an input before and knows seed must arrive before planting.
- **Likely misconception:** the quoted price is the final price and the order ships whole. The quote must itemize each line, and the confirmation must flag partial-fill risk.
- **First success:** quote seed, read the bulk-tier line, order, track the delivery chip to "delivered", then plant the field.
- **Teaching order:** browse, quote, read the price lines, order and track delivery, read standing, then handle a shortage or a cancellation.
- **Safe practice:** quotes move no cash, and a cancelled order previews the restocking fee and standing effect before the player confirms.

## Usability risks

- **Planting before the seed arrives** - prevention: the plant action checks delivery and says "Seed arrives on day N"; recovery: the field plan stays editable while the order is in transit.
- **Cancelling and expecting a full refund** - prevention: the cancel dialog shows the restocking fee and the standing dock; recovery: the receipt shows one refund, and a second cancel cannot mint cash.
- **Treating a partial fill as a full delivery** - prevention: the tracker shows "60 of 100 shipped"; recovery: accept the fill, reduce the order or wait for the rest.
- **A disabled Order with no visible reason** - prevention: when cash is short or stock is gone the button carries the reason in text and shows the max affordable quantity; recovery: the quantity stays editable and a substitute is one click away.
- **A quote that looks settled** - prevention: index, shock and standing lines that can still move are labelled "estimate" and visually distinct; recovery: a stale quote blocks Order with "Prices changed. Review the new quote."

## Emotional experience and pacing

- **Before:** a practical need - the field needs seed.
- **During:** trust-building, with each quote line legible and no surprise at cash.
- **After:** reliability when the order lands, and a fair deal even when it is short.
- **Peak and ending:** the delivery arriving before planting day is the peak; the next quote showing better terms from standing is the ending.

## Juice and feedback moments

- **Quote refreshes** (level 1): price lines update with the bulk tier and the total; reduced motion: same; sound: none.
- **Delivery arrives** (level 2): the delivery chip goes to delivered and the Inbox line posts; reduced motion: static chip; sound: truck horn, opt-in.
- **Shortage banner** (level 1): the shock line attaches to the affected product with substitutes listed; reduced motion: same; sound: none.

## Open questions

- Do students understand prepayment - cash leaves before the goods arrive - without a worked example?
- Is standing best taught by one cancellation penalty, or by a positive first-order bonus?
- How much partial-fill risk is fair before a student feels cheated?

## Acceptance criteria

- [ ] A student can find the supplier, quote, order, track delivery and read standing without JSON or a tool name.
- [ ] The quote shows every player-relevant price line before purchase.
- [ ] Standing changes are visible, explained and never silent.
- [ ] A cancelled order refunds once, shows the fee, and docks standing once.
- [ ] Stock-out, strike, partial fill and no-cash each offer a next valid action.
- [ ] Seed cannot be planted before its delivery, and the UI says why.
- [ ] Delivery and price-shock events land in the Inbox and stay inspectable.
- [ ] The flow works keyboard-only, with reduced motion and color-independent standing.
- [ ] No raw tool name, JSON or id appears on the supplier card, quote or order dialog; product and order are pickers and the quantity is bounded, unit-labelled and defaulted.
- [ ] Cash before -> after, delivery day and partial-fill risk are visible before Order, and Order ends in an in-dialog receipt with "Order another".
- [ ] A disabled Order states its reason in text and offers the next valid quantity or substitute.
- [ ] The order dialog at 360 px has no horizontal overflow, keeps 44 px targets, and axe reports no serious/critical violations.
- [ ] A test names the double-cancel guard: one refund and one standing dock per order.

## Core dependencies (out of scope)

- Supplier standing, availability share and the service-fee multiplier are engine-owned; the UI must read them, never estimate them.
- Seeded price shocks, strikes, rationing and substitute lists are engine draws; the UI can explain an outcome but cannot promise a price.
- Delivery scheduling, prepayment and refund/restocking-fee math live in the engine.
- Bulk-discount tiers and stock caps come from the catalog.
- If standing is not published as a read model, the card can only show a generic supplier and must say so honestly.
