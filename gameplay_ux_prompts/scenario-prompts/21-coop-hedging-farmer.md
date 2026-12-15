# Co-op and price-hedging farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/21-coop-hedging-farmer.md`. Focus: the Guided Farm experience of collective marketing and price risk over a full season.

## Player fantasy

You are the farmer who reads the market like weather: a co-op member with skin in the game, a contract book you understand, and a hedge for the year you fear. You want to feel the deal happen - the offer, the counter, the signature - and to know exactly what each position protects.

## Goals

- **Read the board:** co-op equity, reputation, shared market calendar, contract offers, option chains and your current positions in one view.
- **Be a good member:** join the co-op, meet capital calls on time, split patronage honestly, and understand what a failure or a departure does to equity and NAV.
- **Lock price deliberately:** sign forward and HTA contracts with engine-priced terms, know the delivery slot and unit requirement, and see fees and shortfall penalties before signing.
- **Hedge with eyes open:** open and settle options and futures with catalog premiums, strikes, margin and engine marks - and know what a margin call means.
- **Negotiate honestly:** open a negotiation, make offers within the market band, and accept the engine's hidden reservation as a fact of the world, not a cheat.
- **Protect reputation:** honour deliveries, understand defaults, and see how standing changes later prices and terms.
- **Close the books:** reconcile patronage, contract receipts, hedge P&L, margins, fees and liabilities in both NAV bases.

## Where it appears

- **Guided Farm:** the Market desk with a position ribbon (patronage, contracts, options, futures, reputation), the co-op card, the contract book, the hedge ticket, the negotiation room and the collections tray; the Settlement desk for receipts; the Grain sale wizard for delivery.
- **Manual:** the finance, markets and advanced-systems tool groups - brief here.
- **AI cockpit:** a job view of market calls, Night settlements, margin events and rejected calls with codes - brief here.

## Core loop

1. **Notice** the Market desk: a market report day, a capital call due, a contract delivery window, an option nearing expiry, a margin level.
2. **Choose** the move: join or pay co-op equity, sign or price a contract, open or settle a hedge, make an offer, deliver grain.
3. **Confirm** after a preview: engine price, fees, delivery units, margin required, worst case.
4. **See** the result: contract row locked, position opened, offer recorded, cash or receivable posted, reputation updated.
5. **Plan** the next report day and the next delivery on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Join the co-op | Co-op card | Membership | Posts shares; equity appears |
| Meet a capital call | Co-op card > Call | Amount | Schedules the payable; Night settles it |
| Record a co-op failure | Co-op card | Evidence | Writes down equity and applies the NAV haircut |
| Leave the co-op | Co-op card > Leave | - | Returns or writes off equity per terms |
| Sign a forward contract | Contract book > New | Crop, units, delivery slot, variant | Locks engine-priced terms; unit requirement attached |
| Price an HTA | Contract book > HTA | Contract, price | Sets the futures component of an open HTA |
| Roll / cancel a contract | Contract book > Row | Contract, reason | Reprices from the engine mark with the fee shown |
| Claim force majeure | Contract book > Row | Evidence | Requests relief; requires recorded evidence |
| Open an option | Hedge ticket | Contract, side, quantity, strike | Posts premium and margin; position appears |
| Settle an option | Hedge ticket > Position | Position | Posts intrinsic value and releases margin |
| Buy futures | Hedge ticket > Futures | Contract, contracts | Posts initial margin |
| Close a position | Hedge ticket > Position | Position | Settles P&L and margin |
| Open a negotiation | Negotiation room | Buyer, lot | Starts a bounded session |
| Make an offer | Negotiation room | Price, quantity | Records the offer; counter comes from the engine |
| Settle a negotiated sale | Negotiation room > Accept | Accepted offer | Consumes the lot and posts the sale |

- Contract, position and lot are pickers from the book and the grain store; strike, quantity and price are bounded numbers with units (bu, cents/bu, $ margin, contracts) and default to the nearest engine-published mark or the first usable option.
- Option and futures fields show current state beside the choice: premium per bushel, margin posted, margin remaining, and the maintenance level, so a strike is chosen against real numbers.

## Screens and panels

- **Position ribbon:** patronage estimate, open contracts, option and futures positions, margin posted, reputation and its multiplier effect on the next quote.
- **Co-op card:** equity, shares, capital calls with dates, patronage split, failure risk note, and member actions.
- **Contract book:** rows with contract id, crop, units, price or basis or floor, delivery slot and day, status (open, priced, delivered, settled, defaulted), fees, and a Roll/Cancel/Inspect verb set.
- **Hedge ticket:** option chain with strike, premium, intrinsic and time value; futures with margin rate and maintenance level; a worst-case line and a "what this protects" sentence.
- **Negotiation room:** buyer card, your offer history, the engine counter, rounds left, expiry, and a band indicator that shows your offer is within the market band - never the hidden reservation.
- **Collections tray:** receivables due, contract receipts, default notices with haircut, appeal path and restored standing.
- **Settlement receipt:** every line - price, basis, premium, fees, penalties - marked settled or estimate.
- **Empty state:** "No contracts yet. The co-op card starts your membership; the contract book shows today's offers."

## Feedback and consequences

- **Before commitment:** engine price, basis or floor range, delivery units needed, fees, margin, worst case, and the reputation effect if you default.
- **After commitment:** contract locked, margin or premium posted, offer recorded, patronage updated, and a journal line ("Signed 5,000 bu corn forward at the October slot; shortfall penalty if undelivered").
- **Warnings:** capital call due, delivery window near, margin call, option expiry, contract shortfall risk, co-op failure notice.
- **Never hide:** that a forward locks price but not basis, that an option can expire worthless, or that a margin call can force liquidation.
- **In-dialog receipt:** signing a contract or settling a hedge ends on a receipt inside the dialog - terms locked, premium or margin posted, cash and margin rows, the lesson line - staying until dismissed, with "Do another"; the co-op card and negotiation room reuse it.
- **Deal visible before commitment:** the ticket shows cash before -> after, margin after, worst case, and fees beside the confirm button; the negotiation room shows band position and rounds left before an offer is sent.

## Progression and unlocks

- **New player:** one co-op membership and one forward contract - "Join the co-op" then "Lock a price on one load".
- **Mid game:** HTA and basis variants, the first option, a delivery and collection, and a reputation effect on a quote.
- **Later:** futures margin management, negotiation, force majeure, a co-op failure or a default recovery, and a full season in both NAV bases.

## Failure and recovery

- "You do not have enough grain committed for this contract's delivery slot." -> show required units versus held units and the nearest lots.
- "The margin call was not met within N days; the position was liquidated at the engine mark." -> show the liquidation receipt and the loss.
- "This option expired worthless; the premium is gone." -> show the expiry date and the premium posted.
- "The buyer defaulted; the receivable was haircut and standing reduced." -> show the appeal path and the evidence needed.
- "This offer is outside the market band." -> show the band, not the hidden reservation, and let the player adjust.
- Every rejection stays in the journal with the next valid action.

## Workers and automation

- Delivery loads are work orders: the market desk shows scheduled, in transit and settled.
- Collections are a Night process; the tray shows what will clear tonight and what is waiting on a buyer.
- No automation signs contracts or hedges for the player; the cockpit may propose, the player confirms.

## Accessibility and comfort

- Keyboard path: Market desk -> position -> ticket -> confirm; focus trapped and restored.
- No color-only gain/loss: sign, arrow and word ("+$2,400", "Loss").
- Units everywhere: bushels, contracts, cents/bu, $ margin, dates written out.
- The option chain has a table view; price charts have a text summary and a table toggle.
- Reduced motion turns off tickers and count-ups; the final mark is shown.
- 8th-grade copy; "basis", "HTA", "margin call", "patronage" and "reservation price" are explained on first use - the last as "the lowest price the buyer will take, which you cannot see".
- Keyboard path is complete: the hedge ticket's chain is a table reachable by arrow keys, Escape closes with a discard guard, and focus returns to the position that opened it.
- At 360 px the contract book is one contract per card and the option chain scrolls inside its own table container, never the page; every strike row and accept button is at least 44 px tall.
- Axe is clean on the Market desk and with the hedge ticket open; gain/loss names include the sign and the word, matching the visible "+$2,400 Loss" text.

## Player mental model and learnability

- **Prerequisites:** a sale has a quantity, a price and a buyer; a contract commits you; a price can move before delivery.
- **Likely misconception:** that locking a futures price locks everything, or that a hedge cannot lose. The ticket must separate futures price, basis and fees, and show the worst case of every option or futures position; the settlement receipt is the correction.
- **First success:** joining the co-op and signing one forward contract, then seeing it in the book with its delivery slot.
- **Teaching order:** co-op membership -> forward contract -> delivery and collection -> basis or HTA -> option hedge -> futures margin -> negotiation -> reputation.
- **Safe practice:** practice mode; every contract and hedge has a preview; a position can be inspected before settling.

## Usability risks

- **Option premium is mistaken for the maximum possible loss** - prevention: the ticket shows worst case including margin and forced liquidation; recovery: the position row keeps the realized P&L after settlement.
- **A forward is thought to lock the final price** - prevention: the row separates futures price, basis and fees; recovery: the settlement receipt reconciles.
- **Reputation is assumed to be cosmetic** - prevention: the next quote shows the standing effect as a line; recovery: the collections tray explains the change.
- **A negotiation is gamed against a hidden number** - prevention: the band indicator is shown, the reservation is never displayed, and the copy says the buyer's floor is private; recovery: rounds and expiry bound the attempt.
- **A disabled accept with an invisible reason** - prevention: when a position is locked, expiring or awaiting a mark, the button says which on its face; recovery: the row links to the mark or the expiry date.
- **The margin requirement is read as settled when it is a mark** - prevention: margin lines say "at today's mark" and never show a final figure before the Night settlement; recovery: the settlement receipt restates them.

## Emotional experience and pacing

- **Before:** market anticipation with a hint of nerves - prices move, and this time you have something at stake.
- **During:** the sharp focus of comparing offers, reading the ticket and deciding whether to lock.
- **After:** the satisfaction of a priced contract or a settled hedge; the sober check of a margin call.
- **Peak and ending:** the first fully understood settlement - price, basis, fees, net - is the peak; the season's reconciliation in both NAV bases is the ending. Remove the feeling of casino randomness: every position has a stated purpose and a stated worst case.

## Juice and feedback moments

- **Contract signed** (level 2): the row locks with a seal chip and its terms fold into a summary; reduced motion: static seal; sound: one paper sound, opt-in.
- **Report day price step** (level 1): the board ticks with a neutral tone, color never alone; reduced motion: static value with an arrow; sound: none.
- **Hedge settled** (level 2): the position closes and P&L settles into the margin row; reduced motion: final values; sound: soft ledger click, opt-in.
- **Delivery collected** (level 3): the receivable clears and the contract row turns "Settled"; reduced motion: static settled row; sound: quiet coin, opt-in.
- **Margin call** (level 2): a calm red card with the amount, the cure days and the liquidation risk; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Can a student distinguish basis from futures price before the first contract, or does it need its own lesson?
- Should the hidden reservation price ever be revealed after a negotiation ends, to teach?
- Is a co-op failure too harsh a lesson for a first season, or is it the memorable one?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A contract row separates futures price, basis, fees and penalty terms, and shows the delivery slot and unit requirement.
- [ ] An option or futures ticket shows premium or margin, worst case and the liquidation rule before confirm.
- [ ] A margin call names the amount, the cure days and the consequence of inaction.
- [ ] The negotiation room shows rounds, expiry and the market band but never the hidden reservation price.
- [ ] A buyer default is shown with its haircut, appeal path and standing effect.
- [ ] Co-op equity, capital calls and patronage appear in NAV once, in the correct bucket.
- [ ] The settlement receipt marks each line settled or estimate and matches the ledger.
- [ ] No raw contract, position or tool id is shown on the Market desk; ids live only in the book's disclosure.
- [ ] Every hedge number (strike, quantity, premium, margin) is bounded, unit-labelled and defaulted from the engine mark where safe.
- [ ] The ticket shows cash before -> after and margin after next to the confirm, and ends on an in-dialog receipt with a repeat action.
- [ ] The Market desk is axe-clean, has no page-level horizontal overflow at 360 px, and Escape returns focus to the originating position.
- [ ] A test names the behaviour: the negotiation band indicator never renders the hidden reservation, at any round.

## Core dependencies (out of scope)

- Co-op equity, capital call, patronage split, failure write-down and NAV haircut are engine rules.
- Forward pricing, basis bands, fees, shortfall penalties, default haircuts and collection timing are engine authority.
- Option premiums, intrinsic and time value, margin rates, marks, exercise, expiry and forced liquidation are engine rules.
- Negotiation bands, seeded reservation, round limits and expiry are engine state that must never be exposed to the player.
- Reputation multipliers on price and terms are engine formulas; the UI shows their effect, not their internals.
- Any value the engine does not publish (for example the buyer's reservation) keeps an honest unavailable state - shown as "private" - instead of a UI estimate.
