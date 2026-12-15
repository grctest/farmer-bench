# Supplier-standing shock hedger - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/119-supplier-standing-shock-hedger-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Market desk shows input list prices and active supply shocks with their rationing and expiry, and the engine already applies supplier standing, shock rationing and substitute recovery to an order, but there is no supplier board, no advertised-versus-capped-versus-delivered preview, no hold card, no substitution card and no order receipt that reconciles what was ordered with what arrived.

## What the prompt asks for

- A supplier board with standing band, hold status, active shock, price multiplier and the substitute on offer.
- An order preview that separates advertised availability, the standing-based cap, the stock cap and the quantity that will actually be delivered.
- A hold card: the reason, the amount and the clearing action, blocking procurement until it is paid.
- Substitution that fills the capped shortfall once and never mints extra inventory.
- An expired shock that stops taxing quotes while the standing effect persists honestly.
- A close-the-loop receipt: input cost, substitutions and holds reconciled to cash, inventory and NAV.
- Guided Farm surfaces on the Input market desk plus the inventory strip and suggestion cards; Manual market-input and credit forms; an AI-cockpit view of quote, order and hold calls with the delivered-versus-ordered delta.
- Supplier, product and substitute pickers showing band and unit beside each name; a quantity bounded by the delivered cap with a unit chip and a defensible default; a hold payment pre-filled with the overdue balance.
- Warnings for shock ending, hold active, low stock, planted-window pressure and a falling band.
- Keyboard quantity entry with the delivered cap announced, a discard guard on Escape and focus returned to the supplier card.
- At 360 px the board stacks and the three quantities wrap as labelled lines, every control is a 44 px target, and the dialog is axe-clean with the delivered quantity's accessible name matching its bold label.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Supplier board with band and hold | no | no | no | No supplier entity or board exists; the input price list shows only a supplier id (`market-desk.tsx:757`) |
| Shock banner with window, multiplier, substitute | partial | partial | partial | Shocks list category, severity, price multiplier, rationing and expiry (`market-desk.tsx:783`); `SupplyShockView` has no substitute field (`src/_elysia/app/src/protocol.ts:2776`) |
| Quote separating advertised, capped, delivered | no | partial | partial | `get_input_market` publishes stock, standing and rationing (`markets.ts:2028`); the order form shows no cap line (`action-fields.ts:480`) |
| Order with bounded quantity and unit | partial | yes | partial | `order-input` verb (`action-catalog.ts:660`) over `order_input` (`inputs.ts:158`); quantity is a bounded integer with quick values but no delivered cap (`action-fields.ts:480`) |
| Hold card and clearing action | no | no | no | `supplierHold` exists in the credit engine (`credit.ts:314`, `:812`, `:927`) but no UI reads it |
| Substitution card | no | partial | partial | The engine recovers a provisional 50% with substitutes (`supply-shocks.ts:201`); the UI never offers or explains it |
| Expired shock stops taxing quotes | partial | partial | partial | Expiry is shown on the banner (`market-desk.tsx:815`); no history line says the shock ended, and the Market slice drops it silently |
| Receipt reconciling ordered vs delivered | no | partial | partial | The order result carries requested/fulfilled quantity, rationing and substituteUsed (`input-market.ts:1014`); the generic receipt shows only money details (`action-dialog.tsx:883`) |
| Standing persists and affects the next order | no | yes | partial | Standing is applied in the engine (`input-market.ts:683`, `:797`) and credited on settlement (`input-supplier-standing.ts:24`); nothing shows it |
| Warnings: hold, low stock, shock ending, band falling | no | no | no | No warning surface exists; the shock banner has no countdown language |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- There is no supplier board at all: suppliers are a catalog policy list, not an entity the desk can show, and no slice projects their standing or hold (`src/_elysia/app/src/protocol.ts:2355-2443`).
- The shock banner lists numbers but not the substitute or the days remaining in words (`market-desk.tsx:783`), and `SupplyShockView` does not carry substitutes (`protocol.ts:2776`).
- No quote card separates advertised availability from the standing cap, the stock cap and the delivered quantity, even though the order tool computes all three (`input-market.ts:683`, `:732`).
- The hold is invisible: `supplierHoldOnRecord` (`credit.ts:927`) has no reader in `src/_astro`.
- Substitution happens silently inside `rationedSupplyQuantity` (`supply-shocks.ts:201`); the player is never told a substitute filled part of the order or what it cost.
- The Market desk's input list is catalog list price; the note sends the player to the input market tool (`market-desk.tsx:775`), which exists only as a generic specialist form.
- The order form has no supplier picker, no delivered-cap hint and no live cost (`action-fields.ts:480`).
- The shock disappears when it expires with no dated history line, so the player cannot tell a lifted tax from a new price.
- No suggestion card or inbox line covers a shock during planting, a hold, or a standing band change (`suggestions.ts:100`).
- No glossary entries for shock, rationing, substitute or supplier standing (130 entries; none).

## Proposed UX

- Build an **Input market desk** as one card stack: supplier cards, the shock banner, the inventory strip and two verbs (Order, Substitute). It is the Guided Farm home for the whole feature.
- **Supplier card:** name, band word plus icon (`Trusted`, `Watch`, `On hold`), payment terms, a hold chip when blocked, the products it carries and the payment multiplier as a signed percentage.
- **Shock banner:** product, date window plus days remaining in words, price multiplier, rationing share and the substitute with its own terms; when no shock is active it reads "list price - no shock active" rather than a blank.
- **Order dialog:** product picker with unit, then a quantity slider bounded by the delivered cap with the unit chip, and a live block of four lines - advertised, standing cap, stock cap, delivered - plus the one-sentence reason and cash before → after. Confirm stays disabled until the quantity is valid.
- **Receipt stage:** ordered, delivered and back-ordered lines, the cash delta, the shock or hold state, and "Order again" / "Accept the substitution" instead of a toast.
- **Hold card:** the overdue amount, the clearing action (pay the balance) and what stays blocked; the Order button's disabled text states "On hold - $2,400 overdue" on its face.
- **Substitution card:** the alternate product, how much of the shortfall it fills and its price; it never says "adds to your order".
- **Supplier history:** shocks, holds and settlements as a dated list, including the "shock ended" line.
- Empty state: "No input market yet. Your first seed order opens a supplier relationship."
- Progressive disclosure: board and banner always; quote and order in a dialog; raw market-input forms stay in Manual.

## Data and server needs

- Add an `inputMarket` slice to `DeskViews`: suppliers (id, name, band, score, price multiplier, payment terms, hold amount and reason), active shocks (window, multiplier, rationing, substitutes) and per-product caps.
- Project the delivered cap and its components from the order quote path (`input-market.ts:726`) so the client never recomputes a cap.
- Expose the supplier hold from the credit engine (`credit.ts:927`, `SUPPLIER_HOLD` at `:812`) with the amount and the clearing tool.
- Add substitute offers to `SupplyShockView` or a sibling view, sourced from `supplyShockSubstitutes` (`supply-shocks.ts:174`).
- Extend the order result projection with ordered, delivered and substituteUsed (already in the tool data at `input-market.ts:1014`) plus a back-ordered line the engine derives, as a typed receipt.
- Keep the ignored-filter echo (`market-input-read.ts:11`) so the desk never implies a supplier filter narrowed the board.

## Accessibility

- Quantities always carry units (L, kg) and prices are per unit with tabular figures.
- The shock window is a date range plus days remaining, not a bar alone.
- Standing is a word band with an icon, never colour alone.
- The order dialog supports keyboard entry and announces the delivered cap when the quantity changes; arrow keys adjust the slider.
- Keyboard path: Input market desk → supplier card → order dialog → quantity → Confirm, with Escape closing behind a discard guard and focus returning to the supplier card.
- Reduced motion removes the banner pulse; the text stays.
- At 360 px the board stacks one card per column and the three quantities wrap as labelled lines rather than a sideways table; every control is a 44 px target and the dialog is axe-clean (no serious/critical violations) with the delivered quantity's accessible name matching its bold visible label.

## Player mental model and learnability

- **Prerequisites:** inputs can be scarce, suppliers extend credit, and a quoted quantity is not a promise.
- **Likely misconception:** that advertised availability is what arrives, or that a shock is permanent; the quote must separate advertised, capped and delivered and the banner must show the expiry.
- **First success:** clearing a small hold and seeing an order deliver in full.
- **Teaching order:** read standing → see a shock → order and read the gap → substitute → clear a hold.
- **Safe practice:** practice mode; every order is previewed; substitution is optional.

## Usability risks

- **The quote promises more than will arrive** - prevention: advertised, capped and delivered shown together; recovery: the receipt's delivered line and the substitute offer.
- **A hold looks like a stock-out** - prevention: the hold card names the amount and the action; recovery: pay from the card.
- **Trust risk: a missing shock multiplier reads as zero** - prevention: "list price - no shock active" when no shock applies, and "not published" when the engine has no stock figure, never 0 L.

## Emotional experience and pacing

- **Before:** watchfulness - the market can tighten without warning.
- **During:** the focused negotiation of quantity, price and substitute.
- **After:** relief when the order delivers; resolve when a hold must be paid.
- **Peak and ending:** the peak is clearing a hold just before planting; the ending is the season supplier page. Remove the feeling of being cheated by a quote - the gap must always be explained.

## Juice and feedback moments

- **Order delivers** (level 2): the inventory strip gains the delivered quantity and the receipt settles ordered versus delivered; reduced motion: final numbers; sound: a soft sack thump, opt-in.
- **Hold cleared** (level 3, milestone): the hold chip lifts off the supplier card and the order button re-enables; reduced motion: static change; sound: one clean unlock, opt-in.
- **Shock expires** (level 2): the banner folds to a dated history line and the price returns to list; reduced motion: static line; sound: none.
- The quantity slider and quote lines stay at level 1: no animation on numbers the player is deciding against.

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
- [ ] No raw tool name, JSON or supplier/product id appears on the desk or the order dialog; pickers show human names with band and unit.
- [ ] Order quantity is bounded by the delivered cap, unit-labelled (L, kg) and defaulted to a defensible need; price lines are per unit with tabular figures.
- [ ] The order dialog shows current state (stock, hold, shock) next to the quantity choice and the full deal before Confirm.
- [ ] The order ends in an in-dialog receipt with ordered, delivered and back-ordered lines, and the dialog is axe-clean at 360 px with no horizontal overflow.
- [ ] A test names the behaviour: the advertised/capped/delivered separation and the substitution-fills-only-the-shortfall reconciliation.

## Core dependencies (out of scope)

- Rationed supply quantities, shock price multipliers and expiry are engine rules; the UI displays them.
- Supplier standing from settlement history, holds and their clearing actions are engine state.
- Stock caps, input prices and inventory units are catalog/engine truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
