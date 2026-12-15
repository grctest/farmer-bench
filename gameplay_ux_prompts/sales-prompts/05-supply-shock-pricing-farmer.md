# Supply shock pricing - gameplay UX prompt

> Adapted from `prompts/sales-prompts/05-supply-shock-pricing-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels the squeeze of a real farm economy: diesel jumps, fertilizer gets rationed, and every enterprise on the farm suddenly has to justify itself against the cost of its next input.

## Goals

- Make input-cost shocks visible where the player buys: the Shop, the quote card and the enterprise margin card.
- Teach that a shock changes a price for a reason and for a limited time, with a start, a magnitude and an expected end.
- Show rationing honestly: how much is available, what a substitute costs, and what the shortfall means for the plan.
- Connect the sale side to the input side: which enterprises still make money after the shock, and which should be paused.
- Let the player respond: buy before the price rises, wait it out, substitute, or change what they grow.
- Keep every quote sourced and reproducible so two players with the same seed see the same shock.

## Where it appears

- **Guided Farm:** the Shop's product cards with shock badges, the Margin card on the farm HUD, the plan-queue warning when a chore is priced with a shocked input, and the journal Alerts tab.
- **Manual:** the market input quote read, the input order form, the enterprise economics report, and Records → Inputs → Shock history.
- **AI cockpit:** a decision card showing the model reading a shocked quote, comparing substitutes and changing an order, with the applied multiplier in the trace.

## Core loop

1. **Notice.** A Shop card says "Diesel +12% · supply shock" or an Alert says "Fertilizer rationing active".
2. **Read.** The quote drawer shows the base price, the shock multiplier, availability, substitutes, the expected end and the source.
3. **Compare.** The Margin card shows cost per acre and per enterprise before and after the shock, with the break-even yield.
4. **Choose.** Buy now, wait, substitute, or pause the enterprise. The order form previews total cost and any partial fill.
5. **Confirm.** The order dialog shows quantity, unit price, shock line, delivery ETA and cash after.
6. **See.** A receipt and an Inbox line; the plan queue updates the affected chores.
7. **Do next.** The player re-plans the season or watches for the shock to expire.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Browse shocked inputs | Shop | category filter | Cards with shock badges and availability |
| Inspect a quote | Shop card → Details | product | Base, multiplier, shock ids, substitutes, ETA |
| Order inputs | Shop → Order | product, quantity, delivery | Preview, then order and receipt |
| Compare substitutes | Quote drawer → Substitutes | quantity | Side-by-side effective cost per usable unit |
| Read margins | HUD → Margin card | enterprise | Cost, revenue, margin before/after the shock |
| Pause an enterprise | Margin card → Plan | enterprise, timing | Plan-queue change with a reason |
| Read shock history | Records → Inputs → Shocks | date range | Past shocks, duration, price effect |

- **Order quantity:** a bounded number (1 to the supplier's available units, step 1, whole units), defaulted to the plan's need, with quick chips for the shortfall and the full ration, and the unit and effective price repeated beside it.
- **Product:** a picker of Shop products with the unit, the effective price and a shock badge on each row; substitutes appear in the same picker with their cost per usable unit.
- **Delivery:** a day picker of available delivery windows with the ETA in words ("next morning after ordering"), defaulted to the earliest.

## Screens and panels

- **Shop shock card.** Product name, unit price, a shock chip with the multiplier, an availability bar, a "why" line and a "buy" or "notify me" action.
- **Quote drawer.** A line-by-line build-up: catalog base, supply-shock multiplier, market coupling adjustment, supplier standing, bulk discount, final unit price. Each line names its source and as-of date.
- **Rationing panel.** "Available 380 of 500 units. 120 short. A substitute covers 60 units at +$0.18/unit." With "order partial" and "choose substitute".
- **Margin card.** One row per enterprise: revenue estimate, input cost now, input cost before the shock, margin now, break-even. A red/amber pill is paired with words.
- **Shock history.** A timeline of shock id, category, multiplier, start, expected end and which products were affected.
- **Empty state.** "No supply shocks right now. Input prices still move with markets."

## Feedback and consequences

- Before ordering: the effective unit price, the shock line, the delivery ETA and the cash after the order.
- A partial fill is explicit: "You asked for 500; 380 can ship today, 120 later."
- After ordering: the receipt shows the applied multiplier and the supplier; the plan queue updates any chore whose cost changed.
- If a shock expires while an order is pending, the receipt keeps the price the player actually paid.
- Margin changes are attributed: "Fertilizer +18% reduced corn margin by $41/acre".
- In-dialog receipt after an order: quantity, base price, shock multiplier, final unit price, delivery and cash after, with the supplier named, plus `Do another`; the Shop card and the plan queue update without leaving the dialog.
- Deal before commitment: the order preview shows effective unit price, total, partial fill split and cash after in one block, and the shock line is repeated there - the receipt can never surprise with a multiplier the preview omitted.

## Progression and unlocks

- First input purchase: the basic Shop with one product and no shock noise.
- After the first harvest: shock badges, the quote drawer and substitutes.
- After the first shock: the margin card and "pause or replant" choices.
- Later: bulk buying, forward input contracts (if available) and supplier-standing discounts.

## Failure and recovery

- **Out of stock:** "Sold out until day 214", with a notify action and a substitute list.
- **Partial fill:** the order card shows what shipped, what is back-ordered and the refund/credit rule.
- **Price changed before confirmation:** the dialog re-quotes with a clear "price updated" line and asks again.
- **Cash short:** the order shows cash required versus available and offers a smaller quantity or a later delivery.
- **Wrong unit:** the order form explains the product's unit and refuses a mismatched quantity.

## Workers and automation

- Procurement chores consume worker time; the plan queue shows the delivery window.
- An "input price watch" automation can alert or place a pre-approved order below a threshold, with a rule summary and a log.
- Supplier standing appears as a relationship card; reliable payment improves options, not a hidden discount.

## Accessibility and comfort

- Shock direction is text and icon ("+12%"), never color alone.
- Prices always show the unit and the effective quantity basis.
- The quote build-up can be collapsed but is keyboard reachable.
- Delivery dates are written as day numbers and season names, not only relative ("soon").
- Reduced motion disables the availability-bar animation.
- Keyboard path: Shop card → quote drawer → substitutes → order form → Review → receipt, with the drawer reachable by Enter, Escape closing it and focus returning to the card.
- At 360 px the quote build-up, rationing panel and margin rows stack as labelled lines with no horizontal overflow, quantity steppers keep 44 px targets, and axe is clean for serious/critical; the availability bar's name includes "380 of 500 units", not just its width.

## Player mental model and learnability

- **Prerequisites:** the student buys inputs in the Shop and can read a quote with a unit price.
- **Likely misconception:** a shocked price is the new normal, or the shock also applies to sale prices. The quote drawer must show the start, magnitude and expected end, and the UI must not imply output-commodity shocks.
- **First success:** read a shocked quote line by line, compare a substitute, and place one order with the multiplier visible on the receipt.
- **Teaching order:** read the shock badge, open the quote build-up, compare a substitute, order, then read the margin card.
- **Safe practice:** the quote drawer is read-only, and the order preview shows the effective price and partial fill before cash moves.

## Usability risks

- **Ordering without seeing the shock line** - prevention: the multiplier is on the card and repeated in the order preview; recovery: the receipt keeps the price actually paid even if the shock expires.
- **Assuming a partial fill is a full order** - prevention: the preview says "380 can ship today, 120 later"; recovery: the order card shows shipped versus back-ordered and the refund rule.
- **Losing the quote's reasoning** - prevention: each line names its source and as-of date; recovery: the drawer reopens from the receipt.
- **A sold-out product shown as orderable at $0.00** - prevention: out-of-stock rows print "Sold out until day 214" with a notify action and are disabled with that reason, never a zero price; recovery: the substitute list and the notify-me option.
- **A back-order read as a full delivery** - prevention: the preview splits "380 today / 120 later" and the receipt keeps the split with the credit rule; recovery: the order card lists shipped versus back-ordered and a cancel for the remainder.

## Emotional experience and pacing

- **Before:** a squeeze - diesel is up and the plan is in question.
- **During:** analytic and a little tense while comparing cost per acre.
- **After:** control - the player either absorbed it or re-planned with a reason.
- **Peak and ending:** the margin card showing which enterprise still pays is the peak; the shock expiring in the history is the ending.

## Juice and feedback moments

- **Shock badge appears** (level 1): the chip shows the multiplier and category; reduced motion: same; sound: none.
- **Quote drawer opens** (level 1): lines build in order with source badges; reduced motion: all lines at once; sound: none.
- **Order receipt** (level 2): the applied multiplier and supplier post to the receipt; reduced motion: static receipt; sound: none.

## Open questions

- Does a red margin pill make students pause an enterprise, or do they ignore it until cash is short?
- Is "wait it out" ever the right choice, and does the UI say so honestly?
- Do students read substitute prices as cost per usable unit, or as sticker price?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every shocked input shows the multiplier, the affected category and an expected end.
- [ ] The quote drawer explains the final price line by line.
- [ ] Rationing and substitutes are shown before the order, including a partial-fill preview.
- [ ] The margin card shows how a shock changes enterprise profitability.
- [ ] The same seed produces the same shocks and the same quotes.
- [ ] No raw tool name, JSON or shock id appears on a Shop card or order dialog; the shock reads as a category and a percent.
- [ ] The order dialog repeats the effective unit price and shock line next to the quantity choice, and the receipt's multiplier matches the preview exactly.
- [ ] Quantity is bounded by availability and unit-labelled, and a partial fill is split in the preview as well as the receipt.
- [ ] An out-of-stock product is disabled with a stated reason and a notify action, never shown at $0.00.
- [ ] At 360 px the quote drawer and order dialog have no horizontal overflow and axe is clean for serious/critical.

## Core dependencies (out of scope)

- The seeded supply-shock rolls, catalog shock definitions, duration and multipliers.
- Whether the shock catalog includes output-commodity shocks; if it is input-only, the UI must not imply that sale prices can spike from the same system.
- The supplier price-shock draw on the live quote path and the input stock caps.
- Enterprise economics models that turn input costs into margins.
