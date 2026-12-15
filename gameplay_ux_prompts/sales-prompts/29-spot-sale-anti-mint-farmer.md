# Spot sale integrity - gameplay UX prompt

> Adapted from `prompts/sales-prompts/29-spot-sale-anti-mint-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Walk into the elevator, hear the bid, and shake hands on a fair deal - knowing the price comes from the market, the fees are on the table, and nobody can talk cash out of thin air.

## Goals

- Make the spot sale simple and trustworthy: choose a lot, see the live bid, see fees, sell.
- Show the quote breakdown: quantity x price, minus friction, equals net.
- Guarantee that the receipt matches the quote and that inventory leaving equals cash arriving.
- Reject any attempt to type a price with a clear, friendly explanation - the market sets the price.
- Teach the market rhythm: bids move on report days, and a stale bid should be refreshed.

## Where it appears

- **Guided Farm:** Market > Spot sale card; the sale dialog; the receipt drawer; a "market open" weather-style strip.
- **Manual:** the spot sale form with read-only quote fields, the bid read panel and the ledger reconciliation view.
- **AI cockpit:** the model's quote reads and `sell_spot`-style calls with the engine quote, friction and posted cash side by side.

## Core loop

1. **Notice** the spot board: crop, grade, live bid, unit and buyer.
2. **Choose** a lot and quantity.
3. **Confirm** a preview: gross, friction, net, and the note "price set by the market".
4. **See** the receipt and the ledger: cash up by net, inventory down by quantity.
5. **Next:** sell another lot, or wait for the next report day and compare bids.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read bid | Market > Spot board | Crop, grade | Current bid with day stamp |
| Sell spot | Spot board > Sell | Lot, quantity | Engine quote settles; cash and inventory update |
| Refresh quote | Sale dialog > Refresh | - | Re-reads the current bid; stale bids are dimmed |
| Reconcile | Receipt > Ledger view | Receipt | Shows before/after cash and inventory |
| Compare lots | Spot board > table | Sort by net | Ranks lots by expected net |

- The lot picker lists the player's saleable lots with grade, quantity and unit - never a typed lot id - and the quantity stepper is bounded to the chosen lot's remaining bushels, whole units, with a unit chip; the price is display-only, so there is no price control to bound or default.

## Screens and panels

- **Spot board:** rows per crop/grade with bid, change arrow, day stamp and a "sell" button.
- **Sale dialog:** lot picker, quantity stepper, a read-only quote panel with a lock icon, and the fee line.
- **Receipt:** gross, friction, net in large type, plus lot and quantity.
- **Ledger view:** cash before, cash after, inventory before and after, with the matching delta highlighted.
- **Empty state:** "No saleable lots. Harvest or buy grain first."

## Feedback and consequences

- **Before commitment:** the full quote, the fee, the net and a note when the bid is older than today.
- **After commitment:** receipt, ledger delta, journal and inbox.
- **Rejections:** "The price is set by the buyer - remove the price field to sell." The sale form simply has no editable price; if a manual JSON override includes one, the response explains it was ignored.
- **Fairness cue:** a small "engine-priced" seal on every quote, with a tooltip explaining it cannot be influenced by the player.
- **In-dialog receipt:** the sale ends on a receipt stage inside the dialog - gross, friction, net, lot and quantity, the engine-priced seal - with a "Sell another lot" action and the ledger delta one tap away; it never closes into a bare toast.
- **Deal visible before commitment:** gross, friction and net sit beside the confirm button together with the bid's day stamp, so the player sees exactly what the handshake pays before shaking it.

## Progression and unlocks

- **New player:** a single buyer, one crop, a guided "Read the bid, then sell" lesson.
- **Mid game:** multiple buyers and grades, friction shown, report-day timing.
- **Later:** advice signals, limit orders and AI cockpit bid comparisons.

## Failure and recovery

- "No such lot." -> "Pick a lot from Holdings."
- "This lot's unit is not accepted at the elevator." -> "Sell direct" or "Sell spot" redirect.
- "The bid is stale." -> "Refresh quote" and the new bid is shown.
- "You included a price; the market quote was used instead." -> the receipt shows the engine price and the ignored field.
- A failed sale never removes inventory; the player can retry.

## Workers and automation

- Hauling to the buyer is a chore; the crew panel shows truck availability.
- A worker can accept the posted bid on the player's behalf with a minimum-price guard the player sets.
- In AI mode the cockpit shows the quote, the fees and the cash posted, so a suspicious jump is visible.

## Accessibility and comfort

- Keyboard path: Market > Spot > lot > quantity > Sell.
- The lock icon on the price is paired with text: "Price set by the market".
- Bid changes use arrows and words, not only color.
- All numbers are tabular with units; the receipt can be copied as text.
- Reduced motion disables the ticker animation; the ticker also has a static table.
- Keyboard path is complete: the spot board is a table with sortable headers reachable by keyboard, the quantity stepper accepts typed values, and Escape closes the sale dialog with a discard guard.
- At 360 px the sale dialog is a bottom sheet with a sticky footer: the quote panel stacks its lines and the quantity stepper keeps 44 px targets; the receipt table wraps rather than scrolling sideways.
- Axe is clean (no serious/critical) on the spot board and the sale dialog; the lock icon's accessible name is "Price set by the market", matching the visible text beside it.

## Player mental model and learnability

- **Prerequisites:** the student has a grain lot in Holdings and knows the Market is where sales happen.
- **Likely misconception:** you bargain at the elevator. The price is set by the market, and the form has no price field - that absence is the lesson, not an oversight.
- **First success:** read the bid with its day stamp, sell a lot, and reconcile the receipt net against cash up and inventory down in the ledger view.
- **Teaching order:** read the bid, choose a lot and quantity, the locked quote, fees and net, receipt and ledger, stale-bid refresh, report-day rhythm.
- **Safe practice:** one buyer and one crop in the first week; a failed sale never removes inventory, so retries are free.

## Usability risks

- **Looking for a price field and assuming a bug** - prevention: the lock icon is paired with "Price set by the market" text; recovery: the fairness tooltip explains engine pricing.
- **Selling on a stale bid** - prevention: day stamp on the board and a dimmed stale card; recovery: "Refresh quote" shows the new bid before confirm.
- **Misreading net as gross** - prevention: the preview shows gross, friction and net in that order; recovery: the receipt repeats the same net and the ledger reconciles it.
- **Selling a lot in the wrong unit** - prevention: the unit is repeated on the lot and in the dialog; recovery: an incompatible unit is redirected to a valid channel, never silently mispriced.
- **A stale bid sold at face value** - prevention: a stale quote is dimmed and labelled with its day stamp, and the confirm is disabled until refreshed; recovery: "Refresh quote" shows the new bid and the receipt shows the price actually used.
- **A missing net read as zero** - prevention: if the fee line cannot be computed the net shows "pending", never $0; recovery: the sale is blocked until the quote is complete.
- **Estimate dressed as settled** - prevention: the pre-sale net is marked "(quoted)" and only the receipt shows the settled net that the ledger reconciles.

## Emotional experience and pacing

- **Before:** trust and a hint of skepticism - "is this bid real?"
- **During:** quick, frictionless selling with nothing to fiddle with.
- **After:** vindicated when the receipt matches - the anti-mint promise is felt.
- **Peak and ending:** the receipt reveal is the peak; the ledger view matching cash and inventory is the ending. Remove suspicion: the engine-priced seal answers it.

## Juice and feedback moments

- **Bid tick** (level 1): the bid row updates with an arrow and a word; reduced motion: static value; sound: none.
- **Receipt reveal** (level 3): gross, friction and net reveal in order and the net counts; reduced motion: full receipt; sound: a cash-register chime, opt-in.
- **Ledger reconcile** (level 2): the cash delta and inventory delta highlight and match; reduced motion: highlighted rows; sound: none.
- **Ignored price override** (level 1): the response names the ignored field and shows the engine price; reduced motion: same; sound: none.

## Open questions

- Does removing the price field teach "market-set price" better than a disabled field with an explanation?
- Do students check the ledger after a sale, or does that need a nudge?
- Is the day stamp enough to signal staleness, or does it need a stronger cue?

## Acceptance criteria

- [ ] The spot sale form has no editable price field.
- [ ] The live bid, its day stamp and the unit are visible before the player sells.
- [ ] The preview shows gross, friction and net, and the receipt shows the same net.
- [ ] Cash increases by exactly the receipt net and inventory decreases by exactly the quantity sold.
- [ ] A stale bid is flagged and can be refreshed.
- [ ] A lot in an incompatible unit is redirected to a valid channel, not silently mispriced.
- [ ] A failed sale leaves the lot intact with a clear reason.
- [ ] The result appears in the journal and inbox and links to the receipt and ledger entry.
- [ ] No raw lot id, tool name or JSON appears on the sale dialog; the lot picker shows grade, quantity and unit.
- [ ] The quantity is bounded to the lot, whole units, with a unit chip, and the price has no editable control at all.
- [ ] Gross, friction and net are shown before commitment, marked as quoted, and the receipt shows the settled net.
- [ ] The sale ends on an in-dialog receipt with a "Sell another lot" action, and a test names the anti-mint invariant: cash in equals receipt net and inventory out equals quantity sold.
- [ ] The sale dialog is axe-clean, has no horizontal overflow at 360 px, and the lock's accessible name matches its visible text.

## Core dependencies (out of scope)

- How bids are formed, market report timing and price volatility are engine and market-system behavior.
- Friction rates and fee schedules are calibrated finance values.
- Which buyers accept which units is catalog truth.
