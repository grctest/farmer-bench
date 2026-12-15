# Seed supply, refuge and stewardship - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/64-seed-supply-refuge-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Crop desk has a real Seed board with refuge, isolation and licence gates, the order form carries refuge fields, and the Market desk lists input prices with shock badges, but there is no Supply desk or supply header, no order basket with fills and cancel, no per-product quote/ETA/strike board, no refuge tracker across planting, and no deposit or stock cap in the deal before Confirm.

## What the prompt asks for

- **Know the supply:** stock on hand, incoming orders, quotes, supplier tiers, ETAs, shocks and shortages.
- **Order early:** seed orders with deposits, within stock caps, cancel cleanly when plans change.
- **Meet refuge rules:** acreage evidence at order time and at planting, with shortfall codes that say what to do.
- **Survive shocks:** price spikes, strikes and rationing handled with alternates and retries, never duplicate orders.
- **Keep stewardship:** saved seed, trait licences, germination tests and relicense actions in one place.
- **See the cost of supply:** early versus late, short versus full, cancelled versus compliant, through the season to NAV.
- Screens: Supply desk with a Seed shelf, Market board, Order basket, Refuge tracker, Stewardship card, suggestion cards, journal and inbox.
- The price, deposit, delivery, refuge requirement and total share one block above Confirm; a rationed quantity is an estimate until delivery.
- A missing lot quantity shows "count pending", never zero.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Supply header (deposits, incoming, days to planting, shortage/refuge/stewardship chips) | no | no | no | Closest are the Market chips (`market-desk.tsx:704-711`) and Seed board badges (`seed-production-card.tsx:49-64`) |
| Market board per product: quote, trend, supplier tier, stock, shock, ETA | partial | partial | partial | Input prices `market-desk.tsx:726-782`; shocks `:783-824`; `get_input_market` `markets.ts:2028-2105`; quote derivation `market-input-quote.ts:69-190` |
| Seed shelf: lots with product, variety, quantity, germ test, licence, use-by | partial | partial | no | Seed board `seed-production-card.tsx:66-186`; `SeedLotView` carries `germinationPct` (`protocol.ts:4024-4062`) but the card never renders it |
| Order basket with fill state, deposit, cancel | partial | partial | no | Pending stock appears only inside the order summary (`action-summary.ts:105-140`); `cancel_input_order` is a specialist tool (`inputs.ts:486-513`) with no basket |
| Refuge tracker: required vs registered vs planted, shortfall and advice | partial | partial | no | Per-lot refuge line `seed-production-card.tsx:110-116`; order fields `action-fields.ts:504-517`; gate `input-market.ts:1250-1320`; no planted-acre view |
| Stewardship card: saved seed, traits, germ tests, relicense quote | partial | partial | no | Saved-seed alert and relicense button `seed-production-card.tsx:134-161`; germ tests are absent |
| Order preview: quantity, unit price, deposit, delivery, refuge, total | partial | partial | no | `orderLines` shows unit price, on hand, cost, cash after, delivery, shocks (`action-summary.ts:75-195`); no deposit, refuge line or cap |
| Order receipt with shock note and partial fill | partial | partial | partial | Receipt money lines `action-dialog.tsx:883-935`; detail rows `outcome-banner.tsx:238-250`; `PARTIAL_FILL` copy `language.ts:6` |
| Cancel with refund preview | partial | partial | no | Tool exists (`inputs.ts:486-513`); no refund preview surface |
| Saved-seed or unlicensed lot refused with a relicense path | partial | partial | no | Seed board shows the fine and the button (`seed-production-card.tsx:134-161`); the order form does not offer saved-seed fields in Guided (`action-fields.ts:314-316`) |
| Shock badge with remaining days and an alternate path | partial | partial | partial | Ends day on the badge (`market-desk.tsx:813-815`); no alternate supplier or variety path |
| Stock cap remaining | no | no | no | Cap is engine-only (`input-market.ts:274`, `:675`); the order result reports `supplierStockUnits`, not the cap |
| Order form with pickers and a whole-bag stepper bounded by cap and cash | partial | partial | no | Product picker and integer quantity `action-fields.ts:489-500`; no supplier/variety/lot in Guided; no cap bound; refuge cross-check `action-catalog.ts:2525-2545` |
| Suggestions for strike, cap, refuge, saved seed | partial | n/a | n/a | Saved-seed and isolation cards (`suggestions.ts:353-385`); nothing for strikes or caps |
| Season supply comparison | no | no | no | No supply section in `season-recap.tsx:105-195` |

Legend: yes = a named dashboard surface fully covers it; partial = a named piece covers part of it; no = nothing in the dashboard covers it.

## Gaps

- The Seed board lives inside the Crop desk (`crop-desk.tsx:1007`) with no Supply desk home, no supply header and no cross-lot summary beyond badges.
- The Market board shows catalog list prices, not live quotes, tiers or ETAs; the footnote itself defers those to the input-market tool (`market-desk.tsx:773-780`).
- No order basket: pending orders are visible only as "more arriving day X" inside another dialog (`action-summary.ts:105-140`), and cancellation is a raw specialist tool.
- No deposit in the pre-commit deal even though the engine returns `depositCents` (`input-market.ts:1010`) and cancellation forfeits it (`inputs.ts:497-499`).
- No stock cap shown; the player learns it from a short fill after committing (`input-market.ts:675-693`).
- Refuge is a collapsed "more option" field (`action-fields.ts:314-316`); the deal block never restates required versus registered acres, and there is no planted-acre tracker.
- Germination percentage is projected on each lot (`protocol.ts:4037`) but not displayed anywhere in the seed board.
- No per-product shock window, strike state or alternate suggestion; the shock card lists category and end day only (`market-desk.tsx:787-817`).
- The stewardship surface stops at saved trader seed; there is no germ-test list, use-by note or licence column.
- `get_input_market` exists but is buried in Manual/specialist space, so Guided players never see its quotes, ETA or supplier standing.

## Proposed UX

- **Supply desk with a Seed shelf:** the farm's buying home. Header chips: cash committed to deposits, bags incoming, days to planting, shortage badge, refuge chip, stewardship chip.
- **Market board:** one row per seed or input with today's quote, a small trend arrow, supplier tier, stock band, shock badge with remaining days and an ETA when rationed; a row expands to the quote's components rather than dumping them all.
- **Order basket:** pending rows with ordered versus delivered, deposit, ETA and a Cancel with a refund preview ("refund $900, restocking fee $300"); a delivered row links to the shop or planting.
- **Refuge tracker:** required share, registered acres, planted acres and a shortfall code with one sentence of advice ("6% registered, 10% required - register 4 more acres or plant a non-traited variety").
- **Stewardship card:** one row per lot with SKU, germ test date, trait licence state, use-by note and the relicense action with its quote.
- **Order dialog:** product picker, whole-bag stepper bounded by cap and cash, then supplier, variety and lot pickers under More options, refuge acres and total acres, and a delivery day; the deal block above Confirm shows unit price with its shock/macro components, deposit, total, delivery date, refuge required versus registered, cap remaining and cash after.
- **Receipt:** keeps product, variety, bags, unit price, deposit, delivery date, refuge line and total until dismissed; a partial fill says "rationed - final fill at delivery".
- **Primary flow:** map -> Supply desk -> read the shelf and the planting day -> market row -> order -> refuge line -> Review (deposit, total, delivery) -> Confirm -> basket row -> delivery arrives -> plant -> stewardship.
- **Empty state:** "No seed in the shed. Open the market board to order before planting." with the Order verb inline.

## Data and server needs

- Project the input-market quote per product (unit price components, tier, stock band, ETA, strike/shock state, supplier standing) from `inputMarketQuote` into a typed desk view (`market-input-quote.ts:69-190`).
- Project pending input orders with ordered/fulfilled quantities, deposit and due day from `state.scheduled` (`input-market.ts:899-930`).
- Publish stock caps per category (`INPUT_STOCK_CAPS`, `input-market.ts:274`) so the stepper can bound the order.
- Publish refuge requirement, registered acres and planted acres from the persisted identity (`input-market.ts:861-880`).
- Show `germinationPct`, `vigor` and the sample date already on `SeedLotView` (`protocol.ts:4024-4062`).
- Type the shock window and affected products so an alternate can be suggested (`market-desk.tsx:787-817`).
- Extend `PreviewResult.details` for order_input with deposit, refuge compliance, cap remaining and unit-price components.
- Keep future quotes and the seed of the next shock out of the UI; show the published window only.

## Accessibility

- Keyboard path: map -> Supply desk -> market row -> order dialog -> confirm; focus is trapped and restored (`action-dialog.tsx:137`, `:225-228`).
- Shock and refuge badges carry a word and an icon, never colour alone (`market-desk.tsx:792-814`).
- Units everywhere: bags, seeds/ac, acres, %, $, with tabular figures (`seed-production-card.tsx:93-96`).
- The market board needs a table mode and the refuge tracker a text summary; the seed board is already a labelled section.
- Reduced motion stops the price tick; the arrow and number remain.
- 8th-grade copy; refuge, stewardship, germ test, rationing and trait licence explained on first use - refuge, relicense and trait already exist (`glossary.ts:691-718`).
- At 360 px the basket stacks price, deposit and cancel as full-width lines with no horizontal scroll, and Cancel/Confirm meet 44 px.
- Axe serious/critical clean on the Seed shelf and the order dialog; the refuge chip's accessible name reads "refuge 6% registered, 10% required - short", matching the visible chip.

## Player mental model and learnability

- **Prerequisites:** seed costs money, arrives later, can run out, and some seed has legal conditions.
- **Likely misconception:** ordering once is enough. The desk must show incoming versus on hand, and the refuge gate must explain that evidence is required at order and at planting.
- **First success:** an order that arrives before planting day and plants without a refusal.
- **Teaching order:** read supply, order, plant, refuge, stewardship, then shocks.
- **Safe practice:** practice mode; an order can be cancelled with its refund preview, and a planting can be previewed before it binds.

## Usability risks

- **A partial fill is read as a full delivery** - prevention: the basket row shows ordered versus delivered and the shock that rationed it (`input-market.ts:969-980`); recovery: a shortfall badge links to the planting risk.
- **A shock is assumed permanent** - prevention: the shock badge shows its remaining days (`market-desk.tsx:813-815`); recovery: the trend view shows reversion.
- **Refuge is typed once and trusted forever** - prevention: the tracker shows registered versus actually planted; recovery: the gate names the shortfall and the acres needed (`input-market.ts:1290-1320`).
- **Trust risk - a deposit is forgotten in the cash plan** - prevention: the header shows cash committed to deposits and the deal block shows this order's deposit; recovery: the basket lists each deposit and the cancel refund.
- **A disabled Order with no visible reason** - prevention: when the cap, cash or refuge blocks an order, the button says the number that blocks it and offers the smallest fix; recovery: reduce bags or register refuge.
- **A missing lot quantity is read as zero** - prevention: a lot without a published count shows "count pending" with its last update; recovery: the next delivery updates the shelf.

## Emotional experience and pacing

- **Before:** responsible planning - the season starts with a market and a shed.
- **During:** the alert calm of a buyer working quotes and ETAs, with a spike of tension at a strike.
- **After:** relief when the seed arrives and the field is planted; satisfaction when refuge passes without a scramble.
- **Peak and ending:** the peak is planting on time with no shortage; the ending is the season supply ledger. Remove hoarding anxiety: caps and buffer limits are shown as honest constraints.

## Juice and feedback moments

- **Seed arrives** (level 2): the shelf row fills to the delivered quantity and the incoming badge clears; reduced motion: final numbers; sound: none.
- **Refuge passes** (level 2): the tracker turns to met with the acre numbers; reduced motion: static state; sound: none.
- **Supplier shock** (level 1): the market row shows the strike badge and the ETA change with an arrow; reduced motion: static badge; sound: none.
- **Planting on time** (level 3): the stand card and the supply ledger settle together at the end of the order cycle; reduced motion: final cards; sound: none.

## Open questions

- Is refuge best taught at order time or at planting - or both with the same code?
- Should stock caps be visible from the start or discovered when reached?
- Does the deposit mechanic teach cash planning or add friction for beginners?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] On-hand and incoming seed are shown separately before any order.
- [ ] The order preview shows unit price, deposit, delivery date and refuge requirement.
- [ ] A partial fill is shown as partial, with the planting risk it creates.
- [ ] Refuge evidence is tracked at order and at planting, with the shortfall code and advice.
- [ ] A saved-seed or unlicensed lot is refused with the relicense path and quote.
- [ ] Shock badges show remaining days and an alternate path.
- [ ] The order form uses pickers for product, supplier, variety and lot, and a whole-bag stepper bounded by cap and cash.
- [ ] The order receipt - unit price, deposit, delivery date, refuge line, total - stays in the basket until dismissed.
- [ ] A missing lot quantity shows "count pending", never zero.
- [ ] At 360 px the basket has no horizontal overflow, and axe reports no serious or critical violation on the desk or basket.

## Core dependencies (out of scope)

- Supplier pricing, macro adjustment, shocks, strikes and rationing are engine models (`input-market.ts:595-1005`).
- Stock caps, deposits and delivery timing are engine rules (`input-market.ts:274`, `:321`, `:893-930`).
- Refuge percentage, stewardship audit and trait-license gates are engine authority (`input-market.ts:328-410`, `:1250-1320`).
- Seed inventory consumption at work-order binding and NAV treatment are engine truth.
- A planted-acre refuge view needs engine attribution; until then the tracker shows registered acres only.
