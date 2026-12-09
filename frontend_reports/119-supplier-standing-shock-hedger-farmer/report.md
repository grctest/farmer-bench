# The supplier-standing shock-hedger farmer

## Verdict
Playable with manual fallback: quotes, ordering and clearing all holds work in Manual, but Guided's Order supplies dialog has no product or quantity controls, the Shop cannot open, and no screen shows shock, rationing or supplier standing.

## Player loop
1. Read the input market quote: unit price, shock multiplier, rationing percentage, substitutes, supplier standing multiplier, hold state and delivery ETA.
2. Decide to buy, substitute, wait out the shock or clear a supplier hold.
3. Place the order with a bounded quantity; the engine applies rationing and the persisted stock cap rather than the caller's quantity.
4. Cancel an unwanted order and watch the shock expiry so an expired shock stops taxing quotes.
5. Keep supplier standing by settling promptly; a returned payment creates a hold that must be cleared with a paid reinstatement.
6. Verify delivery and inventory; repeat.

## Required actions
- Orientation: `get_input_market`, `get_credit_status`, `get_reputation`, `get_inventory`.
- Procurement: `order_input`, `cancel_input_order`.
- Hold recovery: `clear_supplier_hold` (all or supplier-specific; `reinstate: true` pays the fee).
- Substitution: `order_input` with an alternate product from the quote's `substitutes`.
- Clock: `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Market quote/shock read (`get_input_market`) | Missing | Yes (product picker) | Job only | No panel; rationing, substitutes, shock ids and standing multiplier land only in inbox text |
| Order input (`order_input`) | Broken | Yes | Job only | Guided derives no inputs because `order_input` has no required schema keys, so the dialog is empty; the Shop prefill is unreachable and lacks quantity |
| Cancel order (`cancel_input_order`) | Missing | Blocked | Job only | `order_id` is an optional entity field with no records, so it is hidden; no open-order list |
| Clear supplier hold (`clear_supplier_hold`) | Missing | Partial - `all` + `reinstate` works, supplier id hidden | Job only | No hold banner; no per-supplier clear |
| Supplier standing (`get_reputation`, quote multiplier) | Missing | Partial - free-text `id` only | Job only | No supplier row, score band or multiplier in the order flow |
| Inventory (`get_inventory`) | Covered | Yes | Job only | Aggregated by product and unit, not by lot |

## Critical gaps
1. **Guided's "Order supplies" cannot produce a valid call.** `deriveInputs` renders only missing required keys plus declared extras (`src/_astro/src/game/action-catalog.ts:576-593`); `order_input` has no required keys and no extras, so the dialog has no product or quantity field. The prefilled Shop route is also unreachable (`src/_astro/src/islands/GameScreen.tsx:112`, `760-768`) and passes only a product id.
2. **The shock context is invisible in Guided.** `get_input_market` is not in the action catalog (`action-catalog.ts:41-337`), so rationing, substitutes, price shock, supplier standing and hold status cannot be read without leaving for Manual.
3. **No input-market panel anywhere.** `get_input_market` returns a rich quote (`src/farmbench/tools/registry/market-input-quote.ts:182-221`) but the inbox renders it as generic text (`src/_astro/src/components/play/inbox-card.tsx:109-157`).
4. **Open orders cannot be managed.** `order_id` is an optional entity key with no records, so it is hidden (`src/_astro/src/components/forms/schema-form.tsx:378`); there is no delivery pipeline or cancel button in either UI.
5. **Supplier holds have no surface.** `clear_supplier_hold` works only through the blunt `all: true` path; the supplier id is hidden, and no banner explains why procurement failed.
6. **Supplier standing is not part of the order decision.** The quote's `supplierStandingPriceMultiplier` and the supplier score are never shown next to the unit price.
7. **Substitution is not suggested.** The engine exposes `substitutes` when rationed, but no UI offers "order the substitute instead".
8. **The plan queue cannot stage a valid order.** It batches Guided catalog calls (up to 12 calls, one dispatcher round; `src/_astro/src/game/plan.ts:14-51`), but the Order supplies dialog produces an empty call, so planning it just queues a no-argument `order_input`.
9. **The AI cockpit cannot be aimed at this persona.** It launches a generic run/season job (`src/_astro/src/islands/AIScreen.tsx`) with no persona or live steering.

## Recommended UX
1. Add an **Input market** card: product rows with unit price, shock multiplier, rationing %, available quantity, substitutes, supplier standing, hold state and ETA, plus Order, Substitute, Cancel and Clear hold buttons.
2. Make the order dialog prefill from the quote, cap quantity at the rationed/available amount, and show the delivered-versus-requested preview.
3. Extend `TurnContext` with suppliers, input quotes and open input orders, and add pickers for `supplier_id` and `order_id`.
4. Route Guided's "Order supplies" through the market card and fix the Shop opener.
5. Show a hold banner with the reinstatement fee and a one-click clear; show the shock expiry day.
6. Advise on substitution explicitly when `substitutes` is non-empty.

## Priority
P1 - High for the Guided order path (currently broken) and the shock/hold visibility; P2 for open-order management.

## Acceptance script
1. Start a fixed-seed, 365-day farm.
2. In Manual, call `get_input_market` for a seed product; confirm price, rationing, substitutes and supplier multiplier are returned.
3. Place an `order_input` with product and quantity; confirm the due day/ETA and one expense posting.
4. Trigger a shock (or a fixed seed with one) and confirm the quote shows rationing and the delivered quantity is capped.
5. Order a substitute and confirm inventory cannot exceed the capped shortfall.
6. Create a supplier hold via a returned payment; confirm `clear_supplier_hold` with `all` and `reinstate` works and posts the fee once.
7. Try to cancel the order; confirm the order id field is missing (current bug) and, after the fix, the picker lists open orders.
8. In Guided, open Order supplies and confirm the dialog is empty (current bug); after the fix, confirm product/quantity are prefilled and the quote context is visible.
9. In the AI cockpit, launch a run and confirm no persona control exists.

## Core dependencies (out of scope)
- SUP-01 (Medium): `inputMarketQuote` advertises 100% of the category cap while `placeInputOrder` applies `0.8 + 0.2 x standing` and the persisted stock cap. This is core work; the UI should display the engine's delivered quantity, not promise the advertised cap.
- Shock expiry and supplier standing persistence are engine behaviour; the UI only needs to surface them.
- All required input-market tools exist in `TOOL_REGISTRY`.
