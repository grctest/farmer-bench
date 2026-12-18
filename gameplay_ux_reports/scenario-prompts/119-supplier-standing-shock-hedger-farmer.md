# Supplier-standing shock-hedger farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/119-supplier-standing-shock-hedger-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Market desk publishes active supply shocks as cards with a price multiplier, a rationing percentage and an expiry day (`src/_astro/src/components/game/market-desk.tsx:833`, `:1131-1152`), the wire type `SupplyShockView` carries category, severity, affected products and expiry (`src/_elysia/app/src/protocol.ts:3284-3295`), and action summaries translate them into "price ×1.25" and "40% rationed" lines (`src/_astro/src/game/action-summary.ts:174-190`). Input price splitting even acknowledges a shock factor (`src/_astro/src/game/input-price-split.ts:79`). But there is no supplier standing board, no hold card with a paying action, no quote separating advertised/capped/delivered quantities, no substitution card and no order receipt that reconciles ordered versus delivered. Supplier standing and holds are absent from the current frontend, so the prompt's central "calm competence under scarcity" loop cannot be played.

## What the prompt asks for

- Read the supplier board: standing band, hold status, active shock, price multiplier and substitute on offer.
- Order honestly: advertised availability, standing-based cap and stock cap, and the quantity actually delivered.
- Clear a hold: a documented action, usually paying the balance.
- Substitute: an alternate product restores the capped shortfall once and mints no extra inventory.
- Survive expiry: a past shock stops taxing quotes while standing persists honestly.
- Close the loop: input cost, substitutions and holds reconcile to cash, inventory and NAV.
- An Input market desk with supplier cards, shock banner, order dialog and substitution picker, plus inventory strip, suggestion cards and journal/inbox results.
- A quote card separating list price from shock price and advertised from delivered quantity, with the reason for the gap.
- An order dialog bounded by the delivered cap with live cost, and an in-dialog receipt with ordered, delivered and back-ordered lines.
- Supplier/product pickers showing band and unit beside the name; hold payment prefilled with the overdue balance.
- Warnings for shock ending, hold active, stock low, planting-window pressure and falling band; "no shock" reads as list price, never a blank multiplier; no stock reads "not published", never 0 L.
- Keyboard slider with arrow keys, Escape discard guard, 360 px wrapping of the three quantities, 44 px targets and an axe-clean dialog.

## Current UX support

Legend: yes = a dedicated, complete surface exists; partial = the capability exists only through generic cards, records or a fragment; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Supplier cards with band and products | no | partial | no | Counterparty panel shows generic standing cards, not supplier-specific `band + products` (`src/_astro/src/components/game/counterparty-panel.tsx:139-226`) |
| Active shock banner with window and multiplier | partial | no | no | Shock cards show `price ×` and `% supply`, with an expiry field published (`src/_astro/src/components/game/market-desk.tsx:1131-1152`; `src/_elysia/app/src/protocol.ts:3284-3295`) |
| Shock expiry shown as dated note | partial | no | no | Shock carries `expiresYearIndex` / `expiresDay` (`src/_elysia/app/src/protocol.ts:3293-3294`) but no "shock ended" history card |
| Quote: list vs shock price | partial | partial | no | `input-price-split.ts` reads a shock `priceMultiplier` (`src/_astro/src/game/input-price-split.ts:79`); no two-line quote card |
| Advertised / capped / delivered quantities | no | no | no | No cap or delivered fields are published; rationing is only a percentage (`src/_elysia/app/src/protocol.ts:3288-3292`) |
| Hold card with reason and pay action | no | no | no | Hold puzzles appear in language copy only (`src/_astro/src/game/language.ts:406`, `:654-656`) |
| Substitution card with shortfall fill | no | no | no | No substitution projection exists in the frontend |
| Order dialog with bounded slider | partial | partial | no | Generic schema form for input orders; no delivered-cap bound (`src/_astro/src/components/forms/schema-form.tsx`) |
| Order receipt: ordered/delivered/back-ordered | no | no | no | Generic tool receipt shows status and lines, not the three quantities (`src/_astro/src/components/game/action-dialog.tsx:984-1082`) |
| Pending deliveries visible | partial | no | no | `pendingInputs` slice is published (`src/_elysia/app/src/protocol.ts:4745-4746`); language has `INPUT_DELIVERY_LATE` / `NEEDS_INPUT_DELIVERY` (`src/_astro/src/game/language.ts:654`, `:754`) |
| Shock lines in action summaries | yes | no | no | "price ×1.25", "40% rationed" (`src/_astro/src/game/action-summary.ts:174-190`) |
| Standing band as word plus icon | partial | no | no | Generic band badges exist (`src/_astro/src/components/game/counterparty-panel.tsx:181-204`) |
| Empty state | partial | no | no | Market desk shows no shocks with no banner; no supplier-specific empty state |

## Gaps

- No supplier projection: supplier standing, products carried, payment terms and holds are not in `DeskViews` (`src/_elysia/app/src/protocol.ts:2735-2839`), so the desk cannot be built.
- `SupplyShockView` publishes a `rationingPct` but no advertised, capped or delivered quantity (`src/_elysia/app/src/protocol.ts:3284-3295`); the prompt's core honesty device cannot be rendered.
- The Market desk renders shocks as a flat list with multiplier and percentage (`src/_astro/src/components/game/market-desk.tsx:1131-1152`); there is no dated window banner, substitute name or "list price" comparison.
- No hold state or paying action is published; the only hold copy is generic (`src/_astro/src/game/language.ts:406`, `:654-656`).
- No substitution projection and no "fills only the shortfall" reconciliation.
- There is no order receipt stage that distinguishes ordered, delivered and back-ordered; `ReceiptStage` is generic (`src/_astro/src/components/game/action-dialog.tsx:1043-1082`).
- `action-summary.ts:174-190` treats a missing multiplier/rationing field as absent, but the UI has no rule that an absent multiplier reads "list price - no shock active" or that missing stock reads "not published", never 0.
- Supplier standing is not connected to the order cap; the cap and therefore the delivered quantity cannot be computed or shown.
- No connection from shocks to the plan queue, so "planting needs the input before the shock deepens" cannot be scheduled.

## Proposed UX

- Reuse the **Market desk** as the Input market hub, adding a supplier tab that lists one card per supplier with band word plus icon, hold chip, payment terms and carried products. Add a shock banner at the top: product, date window plus days remaining, price multiplier and substitute with its own terms. All facts are published values; nothing is reconstructed.
- **Quote card** in the order dialog: list price, shock price, advertised quantity, standing-based cap, stock cap and delivered quantity, followed by a one-line reason ("Your standing allocates 80% of the category cap; stock limits the rest"). Missing multiplier reads "list price - no shock active"; missing stock reads "not published".
- **Order dialog**: quantity slider bounded by the delivered cap, step 1 with L/kg unit chip, defaulting to the smaller of planned need and cap; cost computed live and delivered quantity in bold. Reuse `schema-form.tsx` controls and the action dialog's step→preview→receipt flow (`src/_astro/src/components/game/action-dialog.tsx:115`, `:492-555`).
- **Hold card**: reason ("overdue balance $2,400"), clearing action and what remains blocked; payment prefilled with the overdue balance. Disable Order on its face with "On hold - $2,400 overdue" or "No stock this week", never a tooltip only.
- **Substitution card**: alternate product, how much of the shortfall it fills and its price, with the explicit "will not add inventory beyond your order" line and a receipt reconciliation.
- **Order receipt**: ordered, delivered, back-ordered, cash line and shock/hold state, with `Order again` and `Accept the substitution`. Reuse `ReceiptStage`, `ToolReceipt` and `ReceiptSeal`.
- **Suggestions and inventory strip**: "Fertilizer is rationed - your standing delivers 380 of 500 L" via the suggestions panel; the inventory strip gains the delivered quantity on settlement. Pending inputs from `TurnContext.pendingInputs` show scheduled/in-transit/settled state.
- **Supplier history** in Records: dated shocks, holds and settlements; an expired shock folds to a dated note and no longer taxes quotes.
- No new desk is required; the Market desk, order dialog, inventory strip, plan queue, suggestions and Records cover the loop.

## Data and server needs

- Add typed `SupplierView`, `InputQuoteView`, `SupplierHoldView` and `OrderReceiptView` to `DeskViews` (`src/_elysia/app/src/protocol.ts:2735-2839`): band, payment terms, products, hold reason/amount/clearing action, shock window, list and shock price, advertised/capped/stock/delivered quantities and the reason string.
- Publish a per-product substitution with the exact shortfall it fills and a one-time flag; never let the client infer extra inventory.
- Publish ordered, delivered and back-ordered lines on the order result so the receipt can render them without recomputation.
- Publish shock expiry as a dated history line and keep the standing effect separate from the shock effect.
- Publish `not published` states for missing stock, multiplier and standing instead of zeroes; the UI must be able to distinguish absent from zero.
- Redaction: supplier ids and internal hold codes stay off player surfaces; show human names with band and unit. AI cockpit publishes quote/order/hold calls and rejection codes with delivered-versus-ordered deltas.

## Accessibility

- Quantities carry units (L, kg) and prices are per unit with tabular figures; the shock window is a date range plus days remaining, not a bar alone.
- Standing is a word band with an icon, never colour alone; the three quote quantities wrap to labelled lines rather than a sideways table at 360 px.
- Keyboard path: Input market desk → supplier card → order dialog → quantity (arrow keys) → Confirm, with Escape closing under a discard guard and focus returning to the supplier card (`src/_astro/src/components/game/action-dialog.tsx:264`, `:313-315`).
- Reduced motion removes the shock-banner pulse; the text stays (`src/_astro/src/styles/global.css:216-217`).
- Every control is a 44 px target and the order dialog is axe-clean, with the delivered quantity's accessible name matching its bold visible label.
- A disabled Order names its cause on the control itself; colour is never the only carrier.

## Player mental model and learnability

- **Prerequisites:** the student knows inputs can be scarce, suppliers extend credit and a quoted quantity is not a promise.
- **Likely misconception:** that quoted availability arrives, or that a shock is permanent. The quote card must separate advertised, capped and delivered, and the banner must show expiry.
- **First success:** clearing a small hold and seeing an order deliver in full.
- **Teaching order:** read standing → see a shock → order and read the gap → substitute → clear a hold.
- **Safe practice:** practice mode; every order is previewed and substitution is optional.

## Usability risks

- **The quote promises more than will arrive** - prevention: advertised, capped and delivered shown together; recovery: the receipt's delivered line and the substitution card.
- **A hold looks like a stock-out** - prevention: the hold card names the amount and action; recovery: pay from the card.
- **A substitution is assumed to mint inventory** - prevention: the preview says it fills only the shortfall; recovery: the receipt reconciles.
- **An expired shock still scares the player** - prevention: the banner clears with a dated note; recovery: supplier history.
- **The standing band is read as an exact score** - prevention: band plus source summary; recovery: the settlement history.
- **Trust risk - a missing multiplier reads as zero** - prevention: "list price - no shock active" and "not published" for stock (`src/_astro/src/game/action-summary.ts:174-190`); recovery: the quote card shows the reason for every gap.
- **Order is disabled with no visible reason** - prevention: the greyed control says "On hold - $2,400 overdue" or "No stock this week" on its face; recovery: the hold card's pay action or the substitution card.

## Emotional experience and pacing

- **Before:** watchfulness - the market can tighten without warning.
- **During:** the focused negotiation of quantity, price and substitute.
- **After:** relief when the order delivers; resolve when a hold must be paid.
- **Peak and ending:** the peak is clearing a hold just before planting; the ending is the season supplier page. Remove the feeling of being cheated by a quote - the gap must always be explained.

## Juice and feedback moments

- **Order delivers** (level 2): the inventory strip gains the delivered quantity and the receipt settles ordered versus delivered; reduced motion: final numbers; sound: a soft sack thump, opt-in.
- **Hold cleared** (level 3): the hold chip lifts off the supplier card and Order re-enables; reduced motion: static change; sound: one clean unlock, opt-in.
- **Shock expires** (level 2): the banner folds to a dated history line and the price returns to list; reduced motion: static line; sound: none.
- The order form and quote stay at level 1; no pulsing banner behind the quantity slider.

## Open questions

- How much of the standing calculation should the player see before it feels like a spreadsheet?
- Should shocks be telegraphed by a market rumour, or arrive unannounced?
- Is substitution best taught by a forced shortage, or offered as a quiet alternative first?
- Can the engine publish advertised, capped and delivered quantities, or is only the rationing percentage available today?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The quote shows advertised, capped and delivered quantities together, with the reason for the gap.
- [ ] A hold blocks ordering and has a visible clearing action.
- [ ] A substitution fills only the shortfall and never increases inventory beyond the order.
- [ ] An expired shock no longer changes the quote, and the history says when it ended.
- [ ] Supplier standing persists and affects the next order; input cost reconciles to cash and inventory.
- [ ] No raw tool name, JSON or supplier/product id appears on the desk; pickers show human names with band and unit.
- [ ] Order quantity is bounded by the delivered cap, unit-labelled and defaulted to a defensible need; price lines are per unit with tabular figures.
- [ ] The order dialog shows stock, hold and shock next to the quantity and the full deal before Confirm.
- [ ] The order ends in an in-dialog receipt with ordered, delivered and back-ordered lines, and is axe-clean at 360 px.
- [ ] A test names the advertised/capped/delivered separation and the substitution-fills-only-the-shortfall reconciliation.

## Core dependencies (out of scope)

- Rationed supply quantities, shock price multipliers and expiry are engine rules; the UI displays them.
- Supplier standing from settlement history, holds and their clearing actions are engine state.
- Stock caps, input prices and inventory units are catalog/engine truth.
- Substitution eligibility and one-time shortfall filling are engine rules.
- Any value the engine does not publish keeps an honest "not published" state instead of a UI estimate.
