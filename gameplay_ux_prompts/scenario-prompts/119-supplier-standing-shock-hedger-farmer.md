# Supplier-standing shock-hedger farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/119-supplier-standing-shock-hedger-farmer.md`. Focus: the Guided Farm experience of keeping inputs flowing through rationing shocks, supplier holds and substitution over a full season.

## Player fantasy

When the input market tightens, you are the farmer who still gets what you need at a fair price - because you paid your bills and kept your word. A shortage is not a panic; it is a puzzle: read the shock window, know what your standing will actually deliver, clear the hold, and substitute without fooling yourself about the quantity. The fantasy is calm competence under scarcity.

## Goals

- **Read the supplier board**: standing band, hold status, active shock, price multiplier and the substitute on offer.
- **Order honestly**: see the advertised availability, the standing-based cap and the stock cap - and the quantity that will actually be delivered.
- **Clear a hold**: a hold blocks procurement and is cleared only by the documented action, usually paying the balance.
- **Substitute**: an alternate product restores the capped shortfall once and never mints extra inventory.
- **Survive expiry**: a past shock stops taxing quotes, while the standing effect persists honestly.
- **Close the loop**: input cost, substitutions and holds reconcile to cash, inventory and NAV.

## Where it appears

- **Guided Farm:** the Input market desk with supplier cards, the shock banner, the order dialog and the substitution picker; the inventory strip; suggestion cards ("Fertilizer is rationed - your standing delivers 380 of 500 L"); journal and inbox results.
- **Manual:** the market-input and credit tool groups (quote, order, substitution, hold) with schema-driven forms - brief here.
- **AI cockpit:** the quote, order and hold calls made, the delivered-versus-ordered delta, and any rejected call with its code - brief here.

## Core loop

1. **Notice** the supplier card: a shock badge, a hold chip, a standing band, a low-stock warning.
2. **Choose** the next move: request a quote, order, substitute, clear the hold, or wait out the shock.
3. **Confirm** after a preview that separates list price from shock price and advertised quantity from delivered quantity.
4. **See** the result: the receipt shows ordered versus delivered, the hold clears or stands, the shock window updates.
5. **Plan** the next window - planting needs the input before the shock deepens - on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read supplier standing | Input market desk | Supplier | Shows the band, payment history summary and any hold |
| Check for a hold | Supplier card | - | Shows the reason, the amount and the clearing action |
| View the shock | Shock banner | Product | Shows the window, the price multiplier and the substitute |
| Request a quote | Order dialog | Product, quantity | Shows list price, shock price, advertised and delivered caps |
| Place an order | Order dialog > Confirm | Product, quantity | Posts one expense and a bounded, rationed delivery |
| Accept a substitution | Substitution card | Alternate product | Fills the capped shortfall once; no extra inventory |
| Clear a hold | Hold card | Payment | Restores ordering after the balance posts |
| Review expiry | Supplier history | - | Shows that the old shock no longer affects quotes |

- Supplier, product and substitute fields are pickers showing the supplier's band and the product's unit beside each name ("Maple Ag - Watch - fertilizer, L"); the order quantity is a bounded number or slider from 1 to the delivered cap (step 1, unit chip L or kg, default: the planned planting need or the cap, whichever is smaller), and the hold payment is pre-filled with the overdue balance.

## Screens and panels

- **Supplier board:** one card per supplier with a standing band, a hold chip, payment terms and the products it carries.
- **Shock banner:** the product, the window as dates plus days remaining, the price multiplier, and the substitute with its own terms.
- **Quote card:** list price, shock price, advertised quantity, standing-based cap, stock cap, and a plain sentence explaining the gap ("Your standing allocates 80% of the category cap; stock limits the rest").
- **Order dialog:** quantity slider bounded by the delivered cap, with the cost computed live and the delivered quantity in bold.
- **Hold card:** the reason ("overdue balance $2,400"), the clearing action, and what remains blocked.
- **Substitution card:** the alternate product, how much of the shortfall it fills, and the price - never "adds to your order".
- **Supplier history:** shocks, holds and settlements as a dated list.
- **Empty state:** "No input market yet. Your first seed order opens a supplier relationship."

## Feedback and consequences

- **Before commitment:** list versus shock price, advertised versus delivered quantity and why, stock on hand, and the cash cost.
- **After commitment:** a receipt with ordered, delivered and back-ordered lines; the cash delta; the shock or hold state.
- **Warnings:** shock ending, hold active, stock low, planted-window pressure, standing band falling.
- **Never hide:** that the quote's headline availability is not the delivered quantity, or that a substitution does not increase the order.
- **In-dialog receipt:** the order dialog ends on a receipt stage - ordered, delivered, back-ordered, the cash line, the shock or hold state - with "Order again" or "Accept the substitution", instead of closing to a toast.
- **Deal visible before commitment:** the order dialog shows list price versus shock price, advertised versus capped versus delivered with the one-line reason, stock on hand and cash before -> after in one block above Confirm.

## Progression and unlocks

- **New player:** one supplier and one order; the quote's delivered line is taught immediately.
- **Early:** the first shock and the substitution option.
- **Mid game:** the first hold and its clearing.
- **Later:** multiple suppliers, standing bands, and a season of relationship history.

## Failure and recovery

- "This supplier has a hold on your account: $2,400 overdue. Pay it to restore orders." -> The hold card links to the payment.
- "You ordered 500 L but 380 L will be delivered: your standing caps the allocation and stock is limited." -> The receipt shows both caps; the substitution card offers the rest.
- "The shock ended yesterday. Today's quote no longer includes the scarcity premium." -> The banner clears with a dated note.
- "The substitute fills 120 L of the shortfall. It will not add extra inventory beyond your order." -> The receipt reconciles.
- "No substitute is available for this product in this run." -> An honest unavailable state with the next best product listed.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Haul and delivery appear as work orders; the supplier card shows whether the load is scheduled, in transit or settled.
- The crew can be assigned to pick up a delivery, and the queue shows what is skipped when nobody is free.
- No automation orders around a hold; the hold is always human-visible.

## Accessibility and comfort

- Quantities always carry units (L, kg) and prices are per unit with tabular figures.
- The shock window is a date range plus days remaining, not a bar alone.
- Standing is a word band with an icon, never color alone.
- The order dialog supports keyboard entry and announces the delivered cap when the quantity changes.
- Reduced motion removes the banner pulse; the text stays.
- Keyboard path: Input market desk -> supplier card -> order dialog -> quantity -> Confirm, with arrow keys adjusting the slider, Escape closing with a discard guard and focus returning to the supplier card.
- At 360 px the supplier board stacks one card per column and the quote card's three quantities (advertised, capped, delivered) wrap as labelled lines rather than a sideways table; every control is a 44 px target and the order dialog is axe-clean (no serious/critical violations) with the delivered quantity's accessible name matching its bold visible label.

## Player mental model and learnability

- **Prerequisites:** the student knows inputs can be scarce, that suppliers extend credit, and that a quoted quantity is not a promise.
- **Likely misconception:** that the quoted availability is what arrives, or that a shock is permanent. The quote card must separate advertised, capped and delivered, and the banner must show the expiry.
- **First success:** clearing a small hold and seeing an order deliver in full.
- **Teaching order:** read standing -> see a shock -> order and read the gap -> substitute -> clear a hold.
- **Safe practice:** practice mode; every order is previewed; substitution is optional.

## Usability risks

- **The quote promises more than will arrive** - prevention: advertised, capped and delivered shown together; recovery: the receipt's delivered line and the substitute.
- **A hold looks like a stock-out** - prevention: the hold card names the amount and the action; recovery: pay from the card.
- **A substitution is assumed to mint inventory** - prevention: the preview says it fills only the shortfall; recovery: the receipt reconciles.
- **An expired shock still scares the player** - prevention: the banner clears with a dated note; recovery: the history.
- **The standing band is read as an exact score** - prevention: band plus source summary; recovery: the settlement history.
- **The Order button is disabled with no visible reason** - prevention: the greyed button says "On hold - $2,400 overdue" or "No stock this week" on its face, not only in a tooltip; recovery: the hold card's pay action or the substitution card.
- **A missing shock multiplier reads as zero** - prevention: with no active shock the quote shows "list price - no shock active" rather than a blank multiplier; when the engine has no stock figure, the cap line says "not published", never 0 L.

## Emotional experience and pacing

- **Before:** watchfulness - the market can tighten without warning.
- **During:** the focused negotiation of quantity, price and substitute.
- **After:** relief when the order delivers; resolve when a hold must be paid.
- **Peak and ending:** the peak is clearing a hold just before planting; the ending is the season supplier page. Remove the feeling of being cheated by a quote - the gap must always be explained.

## Juice and feedback moments

- **Order delivers** (level 2): the inventory strip gains the delivered quantity and the receipt settles ordered versus delivered; reduced motion: final numbers; sound: a soft sack thump, opt-in.
- **Hold cleared** (level 3): the hold chip lifts off the supplier card and the order button re-enables; reduced motion: static change; sound: one clean unlock, opt-in.
- **Shock expires** (level 2): the banner folds to a dated history line and the price returns to list; reduced motion: static line; sound: none.

## Open questions

- How much of the standing calculation should the player see before it feels like a spreadsheet?
- Should shocks be telegraphed by a market rumour, or arrive unannounced?
- Is substitution best taught by a forced shortage, or offered as a quiet alternative first?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The quote shows advertised, capped and delivered quantities together, with the reason for the gap.
- [ ] A hold blocks ordering and has a visible clearing action.
- [ ] A substitution fills only the shortfall and never increases inventory beyond the order.
- [ ] An expired shock no longer changes the quote, and the history says when it ended.
- [ ] Supplier standing persists and affects the next order.
- [ ] Input cost and substitutions reconcile to cash and inventory.
- [ ] No raw tool name, JSON or supplier/product id appears on the desk or the order dialog; supplier and product pickers show human names with band and unit.
- [ ] Order quantity is bounded by the delivered cap, unit-labelled (L, kg) and defaulted to a defensible need; price lines are per unit with tabular figures.
- [ ] The order dialog shows current state (stock, hold, shock) next to the quantity choice and the full deal before Confirm.
- [ ] The order ends in an in-dialog receipt with ordered, delivered and back-ordered lines, and the dialog is axe-clean at 360 px with no horizontal overflow.
- [ ] A test names the behaviour: the advertised/capped/delivered separation and the substitution-fills-only-the-shortfall reconciliation.

## Core dependencies (out of scope)

- Rationed supply quantities, shock price multipliers and expiry are engine rules; the UI displays them.
- Supplier standing from settlement history, holds and their clearing actions are engine state.
- Stock caps, input prices and inventory units are catalog/engine truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
