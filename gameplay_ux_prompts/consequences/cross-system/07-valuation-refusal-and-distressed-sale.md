# Valuation, refusal and distressed sale - gameplay UX prompt

> Adapted from `prompts/consequences/cross-system/07-valuation-refusal-and-distressed-sale.md`. Focus: the buyer conversation - the quote, the refusal, the itemized ticket and the sober choice to sell at distressed value.

## Player fantasy

You want to walk into the sale with your eyes open. You want the buyer's quote to come from the real state of the lot or animal, the refusal to be a plain sentence with a way out, and the ticket to explain every line - so the price you accept, even a bad one, is a price you understand.

## Goals

- **Quote from state:** grade, moisture, condition, hold, withdrawal, standing and unit drive the price, not a label the player types.
- **Itemized net:** every fee, discount and dockage is visible before confirm and repeated on the receipt.
- **Refusal is legible:** the exact code in plain words, the reason and the enabling action that releases it.
- **No weaker outlet:** spot, elevator, direct, specialty, processing, donation and collateral all consume the same gate.
- **Standing is earned:** a suspension or default moves only through recorded outcomes, and a suspended buyer cannot be priced around.
- **Distressed is honest:** a forced or late sale shows the haircut, not a hidden one.
- **Once-only settlement:** replaying a ticket or an auction does not double the cash or remove the head twice.
- **Stale quotes cannot settle:** an expired bid is marked and must be refreshed.

## Where it appears

- **Guided Farm:** the Market desk board, the sale wizard, the settlement ticket drawer, the buyer card, the refusal card, the lien card and the Settlement desk.
- **Manual:** the markets, finance and livestock-processing tool groups with lot and buyer pickers - brief.
- **AI cockpit:** every quote, refusal code and settlement call with the state it read - brief.

## Core loop

1. **Notice** a lot ready to sell and the standing or hold beside its price.
2. **Choose** an outlet and compare the net, not just the posted price.
3. **Confirm** after reading the itemized ticket and the refusal check.
4. **See** the cash settle and the lot leave the inventory once.
5. **Revisit** the standing and the history to understand next time's terms.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Get quote | Market board | Lot, outlet, buyer | Prices from persisted state; may mark itself stale |
| Compare outlets | Sale wizard | Lot | Side-by-side net after each outlet's rules |
| Review ticket | Sale wizard | Quote | Itemized gross, discounts, fees and net |
| Confirm sale | Sale wizard | Ticket | Posts cash and removes the lot exactly once |
| Accept distressed | Distress dialog | Outlet, window | Shows the haircut and settles at the lower value |
| Read refusal | Refusal card | Code | Plain reason and the enabling action |
| Release block | Refusal card | Listed action | Runs the engine's enabling tool and re-checks |
| Release lien | Lien card | Asset | Frees it for sale or collateral |
| Settle custom work | Finance desk | Completed order | Pays only with completed-order evidence |
| Refresh quote | Market board | Lot, outlet | Re-prices from current state; the stale stamp clears only when a new quote returns |
| Choose settlement account | Settlement desk | Ticket picker with date and net, account | Posts once; a replayed ticket is disabled as "already settled" |

## Screens and panels

- **Market board:** lots by outlet with posted price, basis, standing chip and hold chip.
- **Ticket drawer:** one row per line - gross, grade discount, moisture dockage, handling, freight, reputation terms - ending in the net.
- **Refusal card:** code, plain sentence, affected ids, the outlet and the release action.
- **Buyer card:** standing, suspension state, the event that moved it and the terms applied.
- **Livestock processing card:** grade, slot, commission and the head write-down, with the slot key shown once.
- **Distressed dialog:** the normal value, the offered value, the difference and why the window is closing.
- **Lien card:** asset, lender, lien amount, release action and the blocked sale.
- **Custom work card:** the order evidence, the completion key and the settled state.
- **Empty state:** "Nothing to sell yet. Harvest, milk or finish an animal and it will appear on the board."

## Feedback and consequences

- **Before commitment:** the itemized net, the standing terms and a clear note if the outlet will refuse.
- **After commitment:** the receipt with the same lines, the inventory removal and the journal entry with the ticket id.
- **Never hide:** a grade discount, a moisture dockage, a reputation term, a refusal code or a distressed haircut.
- **Stale quotes:** the quote dims and the confirm is disabled until refreshed.
- **Duplicate attempts:** "This ticket already settled. The cash is posted once; the receipt is in the journal."
- **Unavailable numbers:** an outlet with no published price shows "no quote" rather than a zero.
- **The deal before you commit:** the sale wizard keeps one fixed line order - gross, grade discount, moisture dockage, handling, freight, reputation terms, net - and shows it before Confirm so outlets can be compared line for line.
- **Receipt in the dialog:** after Confirm sale the wizard shows the settled ticket in the same order, the cash posted, the lot removed once and "Sell another"; the ticket never closes into a toast.

## Progression and unlocks

- **New player:** one spot sale with a full ticket.
- **Mid game:** elevator and specialty contracts, a standing that matters and the first refusal.
- **Later:** livestock processing and auction, a lien and a distressed window.
- **Mastery:** the player reads net, timing and standing before choosing the outlet.

## Failure and recovery

- "This buyer is suspended. No quote will be made until the standing is restored." -> Open the buyer card.
- "Withdrawal active: processing and auction will refuse this animal." -> Wait out the countdown.
- "This lot is sold by the bunch. The elevator takes bushels only." -> Route it to the florist.
- "The quote is stale and cannot settle." -> Refresh the board.
- "The processor slot is taken. The booking key already exists." -> Choose another slot.
- "This machine is pledged. Release the lien before selling." -> Release the lien.
- "No completed order is attached to this custom-work claim." -> Attach the harvest evidence.
- Every refusal keeps the lot selected and names the next valid action.

## Workers and automation

- Trucking and hauling are work orders; the desk shows scheduled, in transit and settled.
- A queued sale re-checks the gate at execution and may be refused even after it was scheduled.
- Custom work pays only against a completed order with its evidence and its once-only key.

## Accessibility and comfort

- Keyboard path: Market board -> lot -> outlet -> ticket -> confirm.
- Refusal, hold, standing and stale states are icon plus text, never color alone.
- Money is shown in dollars and cents with tabular figures; every deduction carries its unit (per bu, per head, flat).
- Reduced motion: the ticket appears with final lines instead of counting.
- Plain words for "basis", "dockage", "standing", "lien" and "distressed" with first-use tooltips.
- At 360 px the ticket lines wrap with the amount right-aligned and the outlet comparison becomes one outlet per row; no horizontal scroll.
- Confirm sale and Accept distressed are at least 44 px, and axe reports no serious or critical violations with the sale wizard and the distress dialog open.

## Player mental model and learnability

- **Prerequisites:** a sale has a quantity, a price and a buyer, and quality changes what is paid.
- **Likely misconception:** "The highest posted price is the best sale." The correction: grade, moisture, fees, basis and timing decide the net.
- **First success:** one sale where the receipt matches the previewed net to the cent.
- **Teaching order:** spot ticket -> grade discount -> refusal -> standing -> processing -> lien -> distressed sale.
- **Safe practice:** practice mode; every sale is previewed and contracts can be inspected before signing.

## Usability risks

- **A stale quote settles a sale** - prevention: the quote is stamped and confirm is disabled when stale; recovery: refresh from the board.
- **Fees are discovered after the sale** - prevention: the ticket itemizes every line before confirm; recovery: the receipt keeps the same lines.
- **A refusal is read as a bug** - prevention: the refusal card states the rule and the way out; recovery: the journal keeps the code in plain language.
- **Trust risk: the settled net differs from the preview** - prevention: the preview and the receipt share one line order and one basis; recovery: the mismatch is shown as a delta with the record id.
- **A disabled Confirm has no visible reason** - prevention: the reason sits beside the button ("Refresh the stale quote", "Withdrawal ends day 214"); recovery: the reason links to the enabling action.
- **The distressed haircut is read as the normal price** - prevention: normal value, offered value and the difference appear together with the window's close time; recovery: the receipt keeps the haircut line.

## Emotional experience and pacing

- **Before:** anticipation and a little calculation.
- **During:** focus while comparing outlets and reading the ticket.
- **After:** satisfaction when the net is understood; sober acceptance when it is not what was hoped.
- **Peak and ending:** the peak is the first fully understood sale; the ending is the season total on the Settlement desk. Remove the feeling of being tricked by the buyer.

## Juice and feedback moments

- **Ticket settles** (level 2): the net counts to its final value and each line settles in order; reduced motion: final numbers; sound: a soft coin, opt-in.
- **Refusal lands** (level 2): the card appears with the code and the way out, calm rather than red-alarm; reduced motion: static card; sound: one low note, opt-in.
- **Distressed sale** (level 3): the haircut line appears and the net settles slowly; reduced motion: final numbers; sound: none or a quiet, serious tone, opt-in.
- **Standing moves** (level 2): the buyer card settles on its new terms; reduced motion: static value; sound: one muted stamp, opt-in.

## Open questions

- How many price signals can a beginner read before the board becomes noise?
- Should the ticket be the primary teaching surface, or the board?
- Is a distressed sale better taught as a dialog or as a visible window on the board?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The ticket itemizes every fee and discount before confirm and after settlement.
- [ ] Every outlet consumes the same grade, hold, withdrawal, safety and standing truth.
- [ ] A refusal names its code in plain words and the enabling action.
- [ ] A distressed sale shows the normal value, the offered value and the difference.
- [ ] Replaying a ticket or auction cannot double-post cash or double-remove a head.
- [ ] Buyer standing changes only through recorded outcomes.
- [ ] The sale wizard keeps one line order from preview to receipt; the settled net reconciles to the preview or shows the delta with its record.
- [ ] Outlets are pickers filtered to those that accept the lot's unit and grade, with incompatible ones disabled and their reason visible.
- [ ] Confirm sale is disabled with a visible reason while the quote is stale or a hold is active, and the reason links to the enabling action.
- [ ] The distress dialog shows normal value, offered value, the difference and the window close time before accept, and the receipt repeats them.
- [ ] The ticket and outlet matrix fit 360 px without horizontal overflow; axe reports no serious or critical violations with the sale wizard open.

## Core dependencies (out of scope)

- Prices, basis, grade discount tables and elevator fees are engine and catalog truth.
- Standing, reputation multipliers and suspension rules are engine models.
- Processor capacity, auction fees and lien rules are engine systems.
- Settlement, NAV and ticket idempotency are engine postings; the UI displays and reconciles them.
