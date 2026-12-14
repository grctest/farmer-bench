# Input supplier counterparty - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-22-input-supplier.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Shop's Inputs tab lists catalog products and hands off to the generic `order_input` form with its preview, and the supplier can appear as one generic counterparty row, but there is no supplier card, itemized quote, delivery tracker, standing drawer or guided cancel, and the product projection cannot even show a price.

## What the prompt asks for

- Make the supplier a named relationship the player can see and reason about, not hidden state.
- Let the player quote, compare and order inputs with the full price story before committing.
- Show plainly how standing changes availability, price and terms, and what moves standing up or down.
- Make prepayment, delivery timing, partial fills, supply shocks and substitutes legible.
- Keep every order cancellable, recoverable and posted exactly once.
- Teach the economics: bulk tier versus cash on hand versus trust.
- In Guided Farm: Shop -> Inputs, supplier card, order dialog, delivery chip, Inbox, Journal and a Relationships section in Holdings; in Manual: the `order_input` form with quote readout, cancel-order action, supplier standing record and the prepaid-expense ledger line; in the AI cockpit: a trace of quote -> order -> partial fill or strike -> delivery -> settlement -> standing change.
- Support browsing inputs, requesting a quote, adjusting quantity, placing an order, tracking delivery, cancelling an order, viewing standing and reading a shock.
- Show the supplier card (name, monogram, standing as word + icon + value, "why this matters", availability meter, service fee, shock banner, history), the quote panel (unit, base, market index, shock, standing, bulk-discount and total lines, quantity cap, on hand and in transit, earliest delivery), the order confirmation (cash due, cash after, delivery day, partial-fill risk, cancel effect on standing), the delivery tracker (ordered, in transit, arriving today, delivered, with filled versus unavailable units), the standing drawer and the empty states.
- Before commitment: itemized quote, delivery ETA, cash after purchase, partial-fill risk and the standing consequence of cancelling; after: an Inbox line, a Journal line and the delivery chip clearing.
- Announce a band change in a sentence, never silently; explain rationing, strikes and price shocks on the affected line.
- One ledger line per order and one refund per cancellation; cancelling twice must not mint cash.
- Recover from no cash, stock out, partial fill, strike, a cancelled order, low standing, planting before delivery and a stale quote - every rejection non-destructive, naming the next valid action.
- Keep the supplier a counterparty in a Relationships view, not a hireable worker; a repeat order still needs a fresh quote; auto-reorder stays out of scope unless the engine supports it; AI mode traces every irreversible purchase.
- Accessibility: standing as word + icon + number, money with `$` and quantities with units, quote lines as a readable table or definition list, a full keyboard path with trapped focus and Escape to cancel, live-region announcements, reduced motion for truck animation, and plain-language explanation of the service fee.

## Current UX support

Legend: yes = the surface does the job today; partial = some raw or adjacent support exists but the player-facing job is not done; no = nothing in the dashboard does it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Supplier card with standing, availability and fee | no | no | no | Only a generic counterparty row (`counterparty-panel.tsx:167-198`); the supplier score is used engine-side (`market-input-quote.ts:76-81`) |
| Browse inputs with price and stock | partial | no | no | `shop-dialog.tsx:150-191` lists name, category and id; the product projection omits price and supplier (`observation.ts:1168-1176`) |
| Itemized quote before ordering | partial | partial | no | The generic form preview (`action-dialog.tsx:249-382`) shows primitive details; quote math is engine-side (`market-input-quote.ts:68-220`) |
| Bulk tier and quantity stepper | no | partial | no | A plain number input (`action-dialog.tsx:501-534`); bulk discounts exist at `market-input-quote.ts:158-...` |
| Order confirmation with delivery and risk | partial | partial | no | `order_input` warns about next-morning delivery in its description (`inputs.ts:163-166`); no partial fill or standing note |
| Delivery tracking chip | no | no | no | No input-order delivery UI; only equipment has a delivery window (`equipment-desk.tsx:901-916`) |
| Cancel with restocking fee preview | no | partial | no | `cancel_input_order` is a Manual tool (`inputs.ts:492-500`); the Shop offers no cancel |
| Standing drawer with history and recovery | no | no | no | `counterparty-plan.ts:287-305` lists linked records, not standing events |
| Shortage, strike and price-shock explanation | no | no | no | Shocks are computed at `market-input-quote.ts:97-121`; no banner or line names them |
| Seed-before-planting guard | partial | partial | no | The tool description says not to plant before `dueDay` (`inputs.ts:163-166`); no screen checks the delivery day |
| Seed lots, spray labels and nutrient context | partial | partial | no | Crop desk reads `seedLots` and `labelChecks` (`crop-desk.tsx:21-26`, `:271-275`) |
| AI quote-to-delivery trace | no | no | partial | Log stream only (`AIScreen.tsx:806-820`) |

## Gaps

- `src/_astro/src/components/game/shop-dialog.tsx:159-183` renders each product as name, category and id with one Order button; no price, unit, stock or supplier appears, because `src/_elysia/app/src/sessions/observation.ts:1168-1176` projects only `productId`, `name` and `category`.
- `src/_astro/src/components/game/shop-dialog.tsx:170-180` prefills only the product key and opens the generic `order_input` form; there is no quantity choice, no quote step and no comparison.
- `src/_astro/src/game/counterparty-plan.ts:9` admits supplier kinds and `:337-343` derives a band, but `counterparty-panel.tsx:190-197` shows only standing/band/reputation lines - no availability share, service fee, shock banner or standing history.
- `src/farmbench/tools/registry/market-input-quote.ts:68-220` already computes the supplier standing multiplier, availability share, bulk tier, strike exposure and price-shock events, yet none of those named lines reach the client.
- There is no delivery chip or order view: the engine returns `dueDay`, `dueYearIndex` and `etaTick` (`inputs.ts:163-166`), and the Inbox only shows informational tool results (`inbox-card.tsx:21-...`), so a pending order is invisible until goods arrive.
- Cancelling exists only as a Manual tool (`inputs.ts:492-500`); the restocking fee and refund live in its description, with no preview or confirmation in the game surface.
- No supplier standing drawer exists; the only history is `counterparty-plan.ts:287-305`, which greps records for the id rather than replaying standing events.
- The prepaid-expense ledger line is not projected for input orders; `observe-views.ts:5026` carries tax prepaid only.
- `src/_astro/src/game/input-plan.ts:455-549` builds seed lots and `:610-677` a fuel price ladder, but both are consumed only by the Crop desk (`crop-desk.tsx:271-275`), never by the Shop that sells them.
- `src/_astro/src/components/game/market-desk.tsx:99-186` shows input prices for matching products, so the Market desk knows prices the Shop cannot show.

## Proposed UX

- **Supplier card (Guided, Shop -> Inputs header):** name and monogram, standing "72/100 - Good" with a one-sentence "why this matters" ("Good standing: standard availability and a small service fee"), an availability meter ("about 80 of 100 units allocatable"), service fee, an active-shock banner when rationing or a strike applies, and the last three events.
- **Product list:** category chips and a row per product with name, unit, current price per unit, on hand and in transit, and a "Get quote" button; the empty state is "New supplier - neutral terms".
- **Quote panel:** definition-list lines for unit price, base price, market index, shock, standing adjustment and bulk discount, then the total, quantity cap, on-hand and in-transit counts, and the earliest delivery day; a note marks which prices are seeded and may still move.
- **Order confirmation:** cash due, cash after purchase, delivery day, partial-fill possibility ("60 of 100 may ship") and what cancelling would do to standing, with Order separated from Cancel.
- **Delivery chip (HUD beside the day stamp):** ordered -> in transit -> arriving today -> delivered, with a partial fill shown as "60 of 100 delivered" and a Cancel button that previews the refund, fee and standing dock.
- **Standing drawer:** the band scale, recent events with signed deltas ("order settled +1", "order cancelled -1"), what raises or lowers standing, and recovery tips.
- **Failure copy:** "You need $X more. Sell grain or reduce the quantity." with the slider still live; "No stock today. Next delivery day N. Substitutes: ..."; "Only 60 of 100 units are available; 60 ship now."; "Prices changed. Review the new quote."
- **Primary flow:** plan a field -> Shop -> Inputs -> supplier card -> quote seed -> adjust quantity and read the bulk tier -> order -> the delivery chip counts down -> plant is refused until the goods arrive -> delivered in the Inbox -> the next quote shows the changed standing.
- **Empty states:** "No orders yet."; "No active shortage."

## Data and server needs

- Extend the product projection (`observation.ts:1168-1176`) with `priceCents`, `unit` and `supplierId` so the Shop can show a price at all.
- Add a typed `supplier` slice to `DeskViews` (`protocol.ts:931-962`): supplier id and name, reputation score and band, availability share, service-fee multiplier, active shock (kind, affected products, substitutes), bulk tiers and standing history.
- Project pending input orders: order id, product, quantity, prepaid cents, order day, delivery day, filled versus unavailable units, status and cancellation terms.
- Reuse the quote computation (`market-input-quote.ts:68-220`) behind a read-only quote route so the quote panel shows the same numbers the order will use, with each line labeled as settled or seeded.
- Extend `PreviewResult` for `order_input` and `cancel_input_order` with cash due, delivery day, partial-fill risk, refund, restocking fee and standing delta.
- Emit order, strike, shortage and price-shock events into the Inbox with a structured card rather than a plain sentence, and add a delivery deadline to `context.deadlines`.

## Accessibility

- Standing always reads as word + icon + number, never colour alone.
- Money carries `$` and quantities carry their units (bags, gallons, tons) on every quote line and in the HUD chip.
- Quote lines are a definition list or a table with a caption, never a chart; the total is text.
- The full keyboard path runs Shop -> product -> quote -> confirm; focus is trapped in the order dialog and Escape cancels without losing the quantity.
- Delivery and standing changes are announced in a polite live region.
- Reduced motion removes truck animation; the ETA text and chip state remain.
- Plain-language mode explains "service fee" as "a small charge based on how much the supplier trusts you".

## Player mental model and learnability

- **Prerequisites:** the student has ordered an input before and knows seed must arrive before planting.
- **Likely misconception:** the quoted price is the final price and the order ships whole. The quote must itemize every line and the confirmation must flag partial-fill risk, so the total and the short shipment are no surprise.
- **First success:** quote seed, read the bulk-tier line, order, track the delivery chip to delivered, then plant the field.
- **Teaching order:** browse, quote, read the price lines, order and track delivery, read standing, then handle a shortage or a cancellation.
- **Safe practice:** quotes move no cash, and a cancelled order previews the restocking fee and standing effect before the player confirms.

## Usability risks

- **Planting before the seed arrives** - prevention: the plant action checks delivery and says "Seed arrives on day N"; recovery: the field plan stays editable while the order is in transit.
- **Cancelling and expecting a full refund** - prevention: the cancel dialog shows the restocking fee and the standing dock; recovery: the receipt shows one refund, and a second cancel cannot mint cash.
- **Treating a partial fill as a full delivery** - prevention: the tracker shows "60 of 100 shipped" with the unavailable units named; recovery: accept the fill, reduce the order or wait for the rest.
- **Trust risk: a price that moves between quote and order** - prevention: seeded lines are labeled and a stale quote asks to be refreshed; recovery: re-quote shows the new total before any cash moves.

## Emotional experience and pacing

- **Before:** a practical need - the field needs seed.
- **During:** trust-building, with each quote line legible and no surprise at cash.
- **After:** reliability when the order lands, and a fair deal even when it is short.
- **Peak and ending:** the delivery arriving before planting day is the peak; the next quote showing better terms from standing is the ending. Remove the feeling that the supplier is a vending machine that sometimes eats the money.

## Juice and feedback moments

- **Quote refreshes** (level 1): price lines update with the bulk tier and the total; reduced motion: same; sound: none.
- **Delivery arrives** (level 2): the delivery chip turns delivered and the Inbox line posts; reduced motion: static chip; sound: truck horn, opt-in.
- **Shortage banner** (level 1): the shock line attaches to the affected product with substitutes listed; reduced motion: same; sound: none.

## Open questions

- Do students understand prepayment - cash leaves before the goods arrive - without a worked example?
- Is standing best taught by one cancellation penalty, or by a positive first-order bonus?
- How much partial-fill risk is fair before a student feels cheated?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can find the supplier, quote, order, track delivery and read standing without JSON or a tool name.
- [ ] The quote shows every player-relevant price line before purchase.
- [ ] Standing changes are visible, explained and never silent.
- [ ] A cancelled order refunds once, shows the fee and docks standing once.
- [ ] Stock-out, strike, partial fill and no-cash each offer a next valid action.
- [ ] Seed cannot be planted before its delivery, and the UI says why.
- [ ] Delivery and price-shock events land in the Inbox and stay inspectable.
- [ ] The flow works keyboard-only, with reduced motion and colour-independent standing.

## Core dependencies (out of scope)

- Supplier standing, availability share and the service-fee multiplier are engine-owned (`market-input-quote.ts:68-220`); the UI must read them, never estimate them.
- Seeded price shocks, strikes, rationing and substitute lists are engine draws; the UI can explain an outcome but cannot promise a price.
- Delivery scheduling, prepayment and refund/restocking-fee math live in the engine (`inputs.ts:158-560`).
- Bulk-discount tiers and stock caps come from the catalog.
- If standing is not published as a read model, the card can only show a generic supplier and must say so honestly.

## Progress (2026-12-13)

- **Ledger:** Partially supported · open (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - counterparty standing
- **Still open** (this report's own Gaps):
  - `src/_astro/src/components/game/shop-dialog.tsx:159-183` renders each product as name, category and id with one Order button; no price, unit, stock or supplier appears, because `src/_elysia/app/src/sessions/observation.ts:1168-1176` projects only `productId`, `name` and `category`. - still open
  - `src/_astro/src/components/game/shop-dialog.tsx:170-180` prefills only the product key and opens the generic `order_input` form; there is no quantity choice, no quote step and no comparison. - still open
  - `src/_astro/src/game/counterparty-plan.ts:9` admits supplier kinds and `:337-343` derives a band, but `counterparty-panel.tsx:190-197` shows only standing/band/reputation lines - no availability share, service fee, shock banner or standing history. - still open
  - `src/farmbench/tools/registry/market-input-quote.ts:68-220` already computes the supplier standing multiplier, availability share, bulk tier, strike exposure and price-shock events, yet none of those named lines reach the client. - still open
  - There is no delivery chip or order view: the engine returns `dueDay`, `dueYearIndex` and `etaTick` (`inputs.ts:163-166`), and the Inbox only shows informational tool results (`inbox-card.tsx:21-...`), so a pending order is invisible until goods arrive. - still open
  - Cancelling exists only as a Manual tool (`inputs.ts:492-500`); the restocking fee and refund live in its description, with no preview or confirmation in the game surface. - still open
  - No supplier standing drawer exists; the only history is `counterparty-plan.ts:287-305`, which greps records for the id rather than replaying standing events. - _likely addressed - verify_ (wave: "counterparty standing")
  - The prepaid-expense ledger line is not projected for input orders; `observe-views.ts:5026` carries tax prepaid only. - still open
  - `src/_astro/src/game/input-plan.ts:455-549` builds seed lots and `:610-677` a fuel price ladder, but both are consumed only by the Crop desk (`crop-desk.tsx:271-275`), never by the Shop that sells them. - still open
  - `src/_astro/src/components/game/market-desk.tsx:99-186` shows input prices for matching products, so the Market desk knows prices the Shop cannot show. - still open
- **Verification:** 2026-12-13 wave audit; spot-checked in source: the Shop Inputs tab still renders name/category/id with one Order button and no price or supplier (`shop-dialog.tsx:159-183`), and the counterparty panel still shows only standing/band/reputation lines; no supplier drawer or delivery chip was found.
