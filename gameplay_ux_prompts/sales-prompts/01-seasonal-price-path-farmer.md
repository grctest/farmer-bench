# Seasonal price path - gameplay UX prompt

> Adapted from `prompts/sales-prompts/01-seasonal-price-path-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels like a farmer who reads the rhythm of the year: grain is scarce and dear before harvest, cheap and heavy at harvest, and patience or a well-timed sale turns into a visibly better check.

## Goals

- Make the seasonal shape of prices legible at a glance: pre-harvest premium, harvest discount, and the slow drift back.
- Teach that "the price today" is not "the price": a sale is a choice against a moving baseline.
- Make storing grain a real trade: seasonal upside versus storage cost, shrink, spoilage and cash needs.
- Keep every crop and animal product on one readable board so the player can compare opportunities.
- Reward a plan (sell some early, hold some) over panic-selling everything on the first offer.
- Preserve fairness: the same seed gives the same path, so a student can replay the lesson.

## Where it appears

- **Guided Farm:** the Price board card on the HUD, the Market desk, a "Today at the farm" suggestion when a lot sits in a strong seasonal window, the tabbed journal (Turns, Inbox, Alerts, Deadlines) and the sell action dialog.
- **Manual:** the market read tool in the tool browser, the marketing-plan form, the sell form and Records → Markets → Price history.
- **AI cockpit:** a market-read decision card for each model tool call showing the quoted close, the seasonal read and the resulting sale with a plain-language trace.

## Core loop

1. **Notice.** The Price board shows a commodity chip ("Corn $4.82 · +6% vs seasonal") or an Inbox line ("Soybeans fell 8% into harvest").
2. **Choose.** The player opens the commodity, compares today's close to the seasonal band, and picks a lot and a quantity.
3. **Confirm.** The sell dialog previews gross, basis, fees and net now versus an estimated net if stored N days (seasonal drift minus storage cost, shrink and spoilage risk).
4. **See.** The Settlement ticket lists price, seasonal note and net; the journal records the sale and the AI cockpit records the decision.
5. **Do next.** The player sets a price alert, reserves part of the lot, or moves the rest to a bin with the storage projector.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the price board | Market desk → Price board | commodity filter, time range | Chart, seasonal band, average line, today's close |
| Open a lot | Lot card → Details | lot | Grade, moisture, quantity, estimated value |
| Sell spot | Market desk → Sell | lot, quantity, buyer, timing | Preview, then a settlement ticket |
| Sell part of a lot | Sell dialog | quantity slider in bu or % | Remainder stays in Holdings |
| Hold to storage | Lot card → Store | bin, target days | Storage projector and quality risk |
| Set a price alert | Commodity page → Alert | commodity, target price, direction | Inbox/Deadline alert when crossed |
| Compare channels | Market desk → Compare | lots | Side-by-side net price by buyer |
| Read the seasonal guide | Records → Markets → Season guide | none | Per-crop calendar, typical bands, the why |

## Screens and panels

- **Price board.** One card per commodity with today's close, a small season ribbon, a delta chip against the seasonal average and one plain sentence ("Near the harvest low: buyers are not paying up yet").
- **Commodity detail.** A price chart with the seasonal average line, shaded pre-harvest and harvest bands, a source badge with an as-of date, and a "what moves this" explainer.
- **Sell-or-store projector.** Two columns: "Sell today: $X net" versus "Store N days: expected $Y net", with storage cost, shrink estimate and a spoilage-risk pill. It always says "estimate, not a promise".
- **Lot card.** Crop, grade, moisture, quantity, unit, days held, current value and a "best window" hint drawn from the seasonal band.
- **Settlement ticket.** Itemized: quantity × engine price, basis, grade or moisture adjustment, fees, net. Never one unexplained number.
- **Empty states.** "No grain to sell yet" links to the harvest checklist; "No price history for this commodity" explains that closes appear after the first evening.

## Feedback and consequences

- Before commitment: today's close, seasonal position, unit, basis, every fee, the net, and the store-versus-sell delta with its assumptions.
- After commitment: a journal line and an Inbox copy of the ticket; the Price board updates the lots held.
- If the player is about to sell into a known discount window, a coach card says so once, with "Sell anyway" and "See the seasonal guide".
- Every dollar not received is attributed: "Harvest discount −$0.31/bu; storage would have cost $0.04/bu/day".
- Alerts fire in the Deadline tab with the enabling sell button.

## Progression and unlocks

- First week: one commodity, one lot, a guided "sell into strength" task with the seasonal ribbon visible.
- After the first harvest: the full Price board and the store-or-sell projector.
- After three sales: channel comparison and partial-lot sales.
- After the first report day: price alerts and the marketing plan.
- Later seasons: a seasonal strategy card recalls last year's sales and asks "what worked?".

## Failure and recovery

- **Sold at the low:** the journal explains the seasonal position after the fact and offers a "plan next year's sales" note; no shaming.
- **Held too long:** the bin card shows the spoilage clock with "Sell now at a discount" and "Dry or aerate" side by side.
- **Market closed:** "Prices update at the evening close. Your order will use today's close." No silent wait.
- **Unit mismatch:** the lot card explains "This lot sells by the bunch, not the bushel" and offers channels that accept it.
- **Stale price:** the offer card is marked stale with a refresh action; there is no way to sell at a stale quote.

## Workers and automation

- Hauling a sale consumes truck and driver time; the plan queue shows what the sale is waiting for.
- A "price watch" automation can be set per commodity. It shows the rule ("sell 25% of corn if price ≥ $5.00 after day 200"), needs one confirmation, and logs every trigger.
- The Crew panel shows a marketing duty and a buyer-contact role; assigning a worker improves negotiation options, not prices by magic.

## Accessibility and comfort

- The season ribbon has a text/table equivalent and never relies on color alone; up/down chips pair arrows with words.
- Charts include a one-line text summary and a data-table toggle.
- Every price shows its unit with grouped thousands and a consistent cents format.
- Keyboard path: board → commodity → lot → sell dialog → confirm, with visible focus.
- Reduced motion disables chart animation and ribbon pulses.
- Plain-language mode defines basis, shrink and dockage on first use.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The seasonal position of today's price is visible before any sale.
- [ ] The store-versus-sell preview shows its assumptions and never promises a price.
- [ ] The settlement ticket itemizes every adjustment from quote to net.
- [ ] A sale can be made from the keyboard alone and read by a screen reader.
- [ ] Replaying the same seed reproduces the same price path and the same sale outcome.

## Core dependencies (out of scope)

- The seeded mean-reverting path and seasonal factor that actually set the evening close; the UI can display them but cannot create them.
- Storage cost, shrink and spoilage models that feed the store-versus-sell projector.
- Catalog base prices and volatility; the board shows a source badge instead of hard-coded numbers.
- If the engine exposes no daily close for a commodity, the board must show "no price yet" rather than invent one.
