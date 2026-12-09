# The seed-supply and refuge farmer

## Verdict
Playable with manual fallback: Manual can read the input market, place seed orders with refuge fields and plant, but cancelling orders and relicensing seed lots are blocked by hidden id fields, and Guided has no market or order book.

## Player loop
1. Read stock, quotes, supplier tiers, pending deliveries, ETAs and shocks before planting.
2. Order seed early with deposits, choosing supplier and variety within stock caps.
3. Pass refuge checks at order time and at planting; keep buffer stock without breaching caps.
4. Reroute around shocks and strikes, cancel or retry without duplicate orders.
5. Keep seed lots licensed and germ-tested, plant, harvest, sell, and repeat across the year boundary.

## Required actions
- Orientation: `get_input_market`, `get_inventory`, `get_observation`.
- Ordering: `order_input` (`product`/`item`, `quantity`/`qty`, supplier, variety, delivery, `refugeAcres`/`refugeTotalAcres`, saved-seed and trait flags), `cancel_input_order`.
- Refuge and stewardship: `relicense_seed`, planting-side refuge gate through `plant_field`.
- Settlement: `plant_field`, `harvest_field`, `sell_product`, `end_phase`/`advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Read input market | Missing | Yes (read-only) | Job only | No quote/stock/ETA/shock card |
| Order seed | Yes (`order_input`) | Yes, but product is free text | Job only | No product picker bound to the handler key; refuge fields are unlabelled numbers |
| Cancel order | Missing | Blocked | Job only | `order_id` is hidden; no open-order list |
| Refuge check | Missing | Partial (numbers render) | Job only | No required-vs-entered helper or shortfall explanation |
| Relicense seed | Missing | Blocked | Job only | Seed-lot id is hidden; no seed-lot list |
| Plant | Yes | Yes | Job only | No refuge shortfall shown at planting |
| Inventory | Yes | Yes | Job only | No seed-lot stewardship detail |

## Critical gaps
1. **No market or order book.** Pending orders, deposits, ETAs and shocks are only visible as raw Inbox text from `get_input_market`.
2. **Cancellation is unreachable.** `schema-form.tsx:378` hides `order_id` because `PlayScreen.tsx:239-274` has no order id options.
3. **Seed-lot stewardship is unreachable.** `relicense_seed` cannot name a lot for the same reason.
4. **Ordering is error-prone.** `order_input` exposes both `product` (read by the handler) and `product_id` (the only picker); the player can fill the picker and still fail with `UNKNOWN_ID`.
5. **The Shop is unreachable in Guided.** `shopOpen` is never set true (`GameScreen.tsx:112`), so the seeds/inputs browser cannot open.
6. **No seed control.** The fixed-seed run cannot be configured from the session form.

## Recommended UX
1. Add an **Input market** card: quotes, stock, supplier tiers, pending deliveries/ETAs and active shocks, with an Order button per product.
2. Add an **Open orders** list with deposit, ETA and Cancel; bind the cancel form's order id to that list.
3. Add a **Seed lots** table with variety, germ test, trait licence and a Relicense action.
4. Make the product picker submit the key the handler reads (`product`/`item`), or normalise `product_id` in the frontend form.
5. Add a refuge helper: required share, acres entered, shortfall code explanation, and a planting-time warning.
6. Open `ShopDialog` from the Guided header and add seed/strategy inputs.

## Priority
P1: order and seed-lot id pickers (block cancellation and relicensing). P2: input market and open-order cards. P2: product key fix and refuge helper. P3: Shop entry point and seed input.

## Acceptance script
1. Open `/play`, choose `get_input_market`, and confirm the quote/stock output appears in the Inbox.
2. Choose `order_input`; enter a seed product, quantity, variety and refuge acres.
3. Confirm the order and read the due day/ETA from the result.
4. Locate the order id in the Inbox, choose `cancel_input_order`, and confirm the order id field is hidden (current) or selectable after the fix.
5. Plant the seed and confirm a refuge shortfall is explained when the share is too low.
6. Choose `relicense_seed` and confirm the seed-lot selector renders after the fix.
7. Repeat on a fixed seed and confirm the same quotes and fills.

## Core dependencies (out of scope)
- M-64-2: no programme document carries a `refuge` list, so `programmeRequiresRefuge`/`refugeOrderGate` can never activate.
- M-64-3: the planting-side refuge check is unreachable.
- `order_input`, `cancel_input_order`, `relicense_seed` and `get_input_market` exist in core; no new core tool is needed.
