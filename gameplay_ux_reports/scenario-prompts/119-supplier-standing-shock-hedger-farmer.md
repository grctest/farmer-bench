# Supplier-standing shock hedger farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/119-supplier-standing-shock-hedger-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Market desk shows live input prices and the Shop can start an input order, and the engine already derives supplier standing, rationed supply, shock multipliers, substitutes, stock caps and holds, but no screen shows a supplier board, shock banner, hold card, advertised-versus-delivered quote or substitution picker.

## What the prompt asks for

- Read the supplier board: standing band, hold status, active shock, price multiplier and the substitute on offer.
- Order honestly: advertised availability, standing-based cap and stock cap shown together with the quantity that will actually be delivered.
- Clear a hold through the documented action, usually paying the balance.
- Substitute: an alternate product restores the capped shortfall once and never mints extra inventory.
- Survive expiry: a past shock stops taxing quotes while the standing effect persists honestly.
- Close the loop: input cost, substitutions and holds reconcile to cash, inventory and NAV.
- A supplier board, shock banner, quote card, bounded order dialog, hold card, substitution card, supplier history and an empty state.
- Warnings for shock ending, hold active, stock low, planted-window pressure and a falling standing band.
- Units everywhere, a date range plus days remaining for the shock window, a word-and-icon standing band, keyboard entry with an announced delivered cap, and reduced motion for the banner pulse.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Supplier board with band, hold chip, terms and products | no | partial | no | `market-desk.tsx:560-602` is an input price list only; a supplier record can appear in `counterparty-panel.tsx` by kind but has no hold chip or product list |
| Shock banner with window, multiplier and substitute | no | no | no | `MarketEventBoard` renders market events, not supply shocks (`market-depth.tsx:762-810`); `supplyShockPriceMultiplier` and `supplyShockSubstitutes` exist (`supply-shocks.ts:112-199`) with no UI |
| Quote card: list, shock, advertised, capped, delivered, reason | no | partial | no | `get_input_market` returns `available`, `rationingPct`, `substitutes`, `capUnits`, `etaDay` per product (`markets.ts:1995-2055`, `market-input-quote.ts:88-220`); the desk shows price and change only |
| Order dialog bounded by delivered cap with live cost | partial | partial | partial | Shop inputs tab orders with a product id (`shop-dialog.tsx:175-180`); `order-input` opens the generic form (`action-catalog.ts:418-423`); no delivered quantity or cost preview |
| Hold card with reason, amount and clearing action | no | partial | no | `clear_supplier_hold` requires a paid reinstatement or marker (`finance-credit.ts:1207-1230`); no hold is projected or explained |
| Substitution card that fills only the shortfall | no | no | no | The engine applies substitutes inside rationing (`supply-shocks.ts:174-199`, `input-market.ts:1016`) but there is no substitution action or preview |
| Supplier history and expired-shock note | no | no | no | No supplier history component; `get_supply_shocks` is a specialist read (`advanced-systems.ts:332`) not linked to the desk |
| Standing persists and affects the next order | partial | partial | no | The quote applies `supplierStandingPriceMultiplier` (`market-input-quote.ts:97-118`); the player never sees the multiplier or its cause |
| In-transit and scheduled orders visible | no | no | no | `inputMarketObservation` reports in-transit cents and scheduled orders (`market-input-read.ts:32-45`) but no desk consumes them |
| Results reconcile to cash and inventory | partial | partial | no | `market-desk.tsx:639-665` inventory table and the journal receipt; no supplier-linked reconciliation |
| Journal/inbox refusals | partial | partial | partial | `OutcomeBanner` explains codes and offers the enabling tool (`outcome-banner.tsx:179-237`); no hold or shock copy in `language.ts:3-30` |

Legend: yes = surfaced and usable; partial = exists but incomplete, buried or read-only; no = absent.

## Gaps

- There is no Input market desk. The `inputs` Shop tab is a flat product list with an Order button (`shop-dialog.tsx:8-12`, `150-200`), and the Market desk's Input prices card (`market-desk.tsx:560-602`) shows only price, change and owned quantity.
- The quote's honest numbers are dropped: `available`, `capUnits`, `rationingPct`, `substitutes`, `strikeExpected`, `priceShockApplied`, `supplierStandingPriceMultiplier`, `etaDay` and `bulkDiscounts` are all computed in `inputMarketQuote` and none is rendered.
- No shock banner: `activeShocks` from `get_input_market` and the market rhythm readout never reach the dashboard, and `context.desks.market.events` is a different system.
- No hold state: holds are persisted as application markers and read by `supplierHoldOnRecord` (`credit.ts:794-804`), but nothing tells the player a hold exists, on which supplier, for how much, or what clears it; only the `clear_supplier_hold` tool can act.
- No substitution picker; the alternate product path is not exposed as an action, so a shortfall cannot be filled deliberately and the "never mints extra inventory" promise cannot be shown.
- No supplier history and no dated "shock ended" note.
- `InputMarketObservation` (in-transit cash, scheduled orders, seed shortage alerts) is not part of `TurnContext` or `DeskViews` (`protocol.ts:925-970`).
- The order form cannot show the delivered quantity, so the player experiences a rationed delivery as a silent partial order.
- No suggestion card ("Fertilizer is rationed - your standing delivers 380 of 500 L") exists in `suggestions.ts:97-341`.

## Proposed UX

- **Input market desk (Market tab, above the price board):** one card per supplier with a standing band word and icon, a hold chip when held, payment terms, and the products it carries. Selecting a card filters the quotes below.
- **Shock banner:** product name, the window as a date range plus days remaining, the price multiplier as a signed percentage, and the substitute product with its own price and availability. When expired it folds into a dated history line.
- **Quote card:** list price, shock price, advertised quantity, standing-based cap, stock cap, and delivered quantity, with one plain sentence explaining the gap ("Your standing allocates 80% of the category cap; stock limits the rest"). The standing multiplier is tagged "engine value".
- **Order dialog:** a quantity slider bounded by the delivered cap, cost computed live, delivered quantity in bold, and the in-transit ETA beside it. Confirm stages the order in the plan tray.
- **Hold card:** the reason ("overdue balance $2,400"), the clearing action with its fee, and what remains blocked until it clears.
- **Substitution card:** the alternate product, how much of the shortfall it fills, and its price - never "adds to your order".
- **Supplier history:** shocks, holds, settlements and standing changes as a dated list with deltas.
- **Primary flow:** notice a shock badge -> read the quote gap -> order within the delivered cap -> accept a substitution for the shortfall -> clear a hold when it appears -> confirm the next order delivers in full.
- **Empty state:** "No input market yet. Your first seed order opens a supplier relationship."

## Data and server needs

- Add an `InputMarketDeskView` (or project `get_input_market` into `TurnContext`) with suppliers, per-product quotes, active shocks, holds, in-transit cents and scheduled orders; the engine already computes all of it (`markets.ts:1995-2055`, `market-input-read.ts:13-45`).
- Expose supplier hold state (supplier id, amount, reason, clearing action, fee) from the persisted application markers used by `clear_supplier_hold`.
- Add a substitution action or prefill that names the shortfall it fills, and return `substituteUsed` in the result so the receipt can reconcile it.
- Keep shock records bounded with their window as start/end day plus days remaining.
- Add hold and shock codes to `language.ts` copy and a supplier source to `suggestions.ts`.

## Accessibility

- Quantities always carry units (L, kg) and prices are per unit with tabular figures.
- The shock window is a date range plus days remaining, never a bar alone.
- Standing is a word band with an icon, never colour alone.
- The order dialog supports keyboard entry and announces the delivered cap in a polite live region when the quantity changes.
- The quote gap sentence is repeated as text beside the numbers; the supplier history is a table with a caption.
- Reduced motion removes the banner pulse; the text and numbers stay.

## Player mental model and learnability

- **Prerequisites:** inputs can be scarce, suppliers extend credit, and a quoted quantity is not a promise.
- **Likely misconception:** the quoted availability is what arrives, or a shock is permanent. The quote card must separate advertised, capped and delivered, and the banner must show the expiry.
- **First success:** clearing a small hold and seeing an order deliver in full.
- **Teaching order:** read standing -> see a shock -> order and read the gap -> substitute -> clear a hold.
- **Safe practice:** practice mode; every order is previewed; substitution is optional.

## Usability risks

- **The quote promises more than will arrive** - prevention: advertised, capped and delivered are shown together; recovery: the receipt's delivered line and the substitution card.
- **A hold looks like a stock-out** - prevention: the hold card names the amount and the action; recovery: pay from the card and watch the order button re-enable.
- **A substitution is assumed to mint inventory** - prevention: the preview says it fills only the shortfall; recovery: the receipt reconciles to the inventory strip.
- **An expired shock still scares the player** - prevention: the banner clears with a dated note; recovery: the supplier history.
- **Trust risk - the standing band is read as an exact score** - prevention: band plus a source summary, and the score labelled secondary; recovery: the settlement history.

## Emotional experience and pacing

- **Before:** watchfulness - the market can tighten without warning.
- **During:** the focused negotiation of quantity, price and substitute.
- **After:** relief when the order delivers; resolve when a hold must be paid.
- **Peak and ending:** the peak is clearing a hold just before planting; the ending is the season supplier page. Remove the feeling of being cheated by a quote - the gap must always be explained.

## Juice and feedback moments

- **Order delivers** (level 2): the inventory strip gains the delivered quantity and the receipt settles ordered versus delivered; reduced motion: final numbers; sound: a soft sack thump, opt-in.
- **Hold cleared** (level 3): the hold chip lifts off the supplier card and the order button re-enables; reduced motion: static change; sound: one clean unlock, opt-in.
- **Shock expires** (level 2): the banner folds to a dated history line and the price returns to list; reduced motion: static line; sound: none.
- **Delivered cap changes** (level 1): the bold delivered number updates as the slider moves; reduced motion: same; sound: none.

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
- [ ] Supplier standing persists and affects the next order, visibly.
- [ ] Input cost and substitutions reconcile to cash and inventory.

## Core dependencies (out of scope)

- Rationed supply quantities, shock price multipliers and expiry are engine rules (`supply-shocks.ts:112-199`); the UI displays them.
- Supplier standing from settlement history, holds and their clearing actions are engine state.
- Stock caps, input prices and inventory units are catalog/engine truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): workspace tabs; ~75 code sentences.
- **Still open:**
  - There is no Input market desk. The `inputs` Shop tab is a flat product list with an Order button (`shop-dialog.tsx:8-12`, `150-200`), and the Market desk's Input prices card (`market-desk.tsx:560-602`) shows only price, change and owned quantity.
  - The quote's honest numbers are dropped: `available`, `capUnits`, `rationingPct`, `substitutes`, `strikeExpected`, `priceShockApplied`, `supplierStandingPriceMultiplier`, `etaDay` and `bulkDiscounts` are all computed in `inputMarketQuote` and none is rendered.
  - No shock banner: `activeShocks` from `get_input_market` and the market rhythm readout never reach the dashboard, and `context.desks.market.events` is a different system.
  - No hold state: holds are persisted as application markers and read by `supplierHoldOnRecord` (`credit.ts:794-804`), but nothing tells the player a hold exists, on which supplier, for how much, or what clears it; only the `clear_supplier_hold` tool can act.
  - No substitution picker; the alternate product path is not exposed as an action, so a shortfall cannot be filled deliberately and the "never mints extra inventory" promise cannot be shown.
  - No supplier history and no dated "shock ended" note.
  - `InputMarketObservation` (in-transit cash, scheduled orders, seed shortage alerts) is not part of `TurnContext` or `DeskViews` (`protocol.ts:925-970`).
  - The order form cannot show the delivered quantity, so the player experiences a rationed delivery as a silent partial order.
  - No suggestion card ("Fertilizer is rationed - your standing delivers 380 of 500 L") exists in `suggestions.ts:97-341`.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
