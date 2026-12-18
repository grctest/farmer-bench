# Limit orders and price provenance - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/12-limit-order-price-provenance-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - limit orders really work: a parked order is evaluated at the Night close, fills at the authoritative spot quote and settles through the normal sale path, with rejection and expiry notices (`market-system.ts:1681-1832`). The price board also carries a source badge from the engine's provenance (`market-desk.tsx:646-656`). But there is no order ticket, no orders panel with lifecycle states, no fill receipt, no stop orders and no source drawer: parked orders render as a generic engine slice, and the lot's projected `priceSourceId` is never shown.

## What the prompt asks for

- Place a limit or stop order and leave it alone until it fills, expires or is cancelled.
- Unmistakable order state: working, partially filled, filled, expired, cancelled, rejected.
- Provenance on every price: source, as-of day and whether it is provisional.
- The lesson that a price is a claim with evidence, not a fact from nowhere.
- A fill as a real settlement with a ticket, never a notice that leaves the lot untouched.
- Timely notification plus an inspectable history.
- Guided Farm: an Orders panel in the Market desk, a working-order chip on the lot card, fill notifications in the journal Inbox.
- Manual: the limit/stop order form, the orders list, and Records → Markets → Price sources.
- AI cockpit: a decision card showing an order placed, waited and filled or cancelled, with the price source attached.
- An order ticket with lot picker, bounded unit-labelled quantity, a bounded target defaulted to the current close with a stepper and the gap in percent, and an expiry day picker of open market days defaulted 30 days out.
- A stop order that says the fill price can differ from the trigger, and an edit form prefilled from the working order with a "price updated" line.
- An orders history with every state change and its reason, a price source drawer (constant id, source name, value, unit, observed day, trust sentence), and a "no fill engine" honest state.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game` desks and wizards), Manual (`/play` tool index and forms), AI cockpit (`/ai` transcript and the RunDetail decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Place a limit order | partial | partial | partial | `place_limit_order` is a generic catalog action (`action-catalog.ts:900-906`) that parks a scheduled item (`markets.ts:378-431`). |
| Place a stop order | no | no | no | No stop-order tool exists in the markets registry; only the limit order is registered (`markets.ts:378-431`). |
| Order state: working, filled, expired, cancelled, rejected | partial | partial | no | The parked slice exposes `crossing`, `dueDay` and the engine quote (`observe-views.ts:1468-1490`); fills, expiries and rejections become notices (`market-system.ts:1681-1832`). No state chip exists. |
| Orders panel with rows and actions | partial | partial | no | `Parked orders` is rendered by `EngineSlice` (`market-desk.tsx:1323-1327`, `market-depth.tsx:1254-1318`), showing title-cased key/value rows, not order rows with verbs. |
| Working-order chip on the lot card | no | no | no | `SaleableLots` has no order chip (`market-depth.tsx:192-374`). |
| Price source badge next to prices | partial | partial | no | The price board shows `sourceId` in a badge with `sourceLabel` as its title (`market-desk.tsx:646-656`); `MarketPriceView` carries source, label, confidence and day (`protocol.ts:3432-3446`). |
| Price source drawer with as-of day and trust sentence | no | no | no | No drawer exists; the row's `day` is the market day, not a per-source as-of stamp, and neither confidence nor citation is rendered (`observation.ts:5676-5700`). |
| Lot quote provenance | no | no | no | `SaleableLotView.priceSourceId` is projected (`protocol.ts:1194`, `observation.ts:407`) but never rendered in the lot list (`market-depth.tsx:192-374`). |
| Fill creates a settlement ticket | partial | partial | no | A fill calls `sellSpotLot` and appends a notice (`market-system.ts:1784-1811`); no ticket component links to it. |
| Fill/expiry notification in Inbox | partial | partial | no | Notices surface in the journal Notices tab with raw ids (`journal-panel.tsx:907-985`); there is no dedicated order notification card. |
| In-dialog receipt with source and "if it never fills" | partial | partial | no | The shared receipt prints settlement-shaped lines (`action-dialog.tsx:1043-1133`); the parked-order result has no source and no never-fills line (`markets.ts:423-429`). |
| Edit or cancel a working order | no | no | no | No cancel or edit tool is registered for `limit_order` items; `manage_markets` does not remove them (`market-rhythm.ts:43-79`). |
| Order history with states and reasons | partial | partial | no | Notices accumulate in the journal (capped, `market-rhythm.ts:91-133`); parked orders vanish once filled or expired, and there is no table with a reason per state. |
| Honest "no fill engine" state | yes | yes | n/a | A fill engine exists (`market-system.ts:1681-1832`), so the honest absence state is not needed - but the orders panel never says that fills happen only at the Night close (that rule lives in the tool description, `markets.ts:382-383`). |

## Gaps

- The order ticket is the generic form: no lot-bound entry point (the optional `inventoryLotId` field is not prefilled from a lot card), no target defaulted to the current close, no stepper, no gap in percent and no expiry picker of open market days (`markets.ts:384-431`, `action-fields.ts:800-805`).
- `expiresDay` is optional (`action-fields.ts:405-408`) and the server defaults `dueDay` to today (`markets.ts:411`), so leaving it blank makes the order expire at the next Night; the form gives no warning.
- `inventoryLotId` is only an optional form field (`action-fields.ts:405-408`), not bound to a chosen lot or shown on the lot card; with no lot bound, the Night fill picks a lot by product, then the first saleable lot (`market-system.ts:1721-1730`), so the order can sell a lot the player never chose.
- No stop order exists in the engine, so the trigger-versus-fill lesson cannot be shown.
- `Parked orders` is a generic slice: title is the raw order id and rows are title-cased keys; the engine caps the list at four orders and the generic slice renders at most six rows (`observe-views.ts:1468-1490`, `market-depth.tsx:1109`, `:1254-1318`), instead of a row with commodity, quantity, target, expiry, a status word and actions.
- There is no state vocabulary in the UI: the parked slice knows only `crossing` and `dueDay` (`observe-views.ts:1478-1486`), while filled, expired and rejected live only in notice text (`market-system.ts:1681-1832`).
- The `crossing` flag compares the limit with the plain market price (`observe-views.ts:1475-1484`), while the fill compares it with the lot's spot quote including grade and standing (`market-system.ts:1731-1738`), so a row can read "crossing" and not fill, or the reverse.
- A limit fill executes at the engine quote, not the limit (`market-system.ts:1797-1799`); the ticket never says the fill can be better than the target.
- A partial fill silently ends the order: the fill quantity is the minimum of the lot's remaining quantity and the order quantity, and the scheduled item is removed whenever it can fill (`market-system.ts:1743-1753`, `:1784-1828`); there is no partially-filled state and no remainder order.
- A fill settles through `sellSpotLot` (`market-system.ts:1784-1811`) but the player gets a notice, not a receipt with executed price, fees, net and a link to the full ticket.
- The price source badge is inert: no drawer, no confidence word, no trust sentence (`market-desk.tsx:646-656`); the engine publishes `sourceId`, `sourceLabel`, `confidence` and `citation` (`markets.ts:466-474`, `:530-538`) and the protocol projects all but the citation (`protocol.ts:3432-3446`, `observation.ts:5690-5696`).
- `SaleableLotView.priceSourceId` is projected and dropped (`protocol.ts:1194`, `market-depth.tsx:192-374`).
- No order edit, no cancel, no duplicate warning and no expiry extension exist (`markets.ts:378-431`, `market-rhythm.ts:43-79`).
- No Records → Markets → Orders or Price sources surface exists; Records is a flat id list (`records-dialog.tsx:104-120`).
- The AI trace names `place_limit_order` and any error, never the target, the source or the fill (`decision-trace.ts:175-246`, `RunDetail.tsx:89-93`).

## Proposed UX

- **Orders strip** at the top of the Market tab: `1 working · 0 filled today · next check tonight`, with the count as a button that filters the orders table.
- **Order ticket** opened from a lot or the desk: lot picker, quantity with the unit and a max, target price defaulted to the current close with a stepper and `3.5% above the close`, an expiry picker of open market days defaulted to 30 days out, and a note: `This order does not reserve a buyer. The lot stays yours until it fills.`
- **Gap line:** `Current $4.82 · target $5.00 · +3.7%` updating live, with `Estimated net at target $2,450` under it.
- **Never-fills line:** `If it never fills, the order expires on day 210 and the lot stays in storage.` repeated on the receipt.
- **Orders table:** one row per order: `Corn · 500 bu · sell at $5.00 · expires day 210 · Working · checked day 205`, with a status chip that is a word plus an icon, and `Edit` / `Cancel` row actions.
- **Order detail:** a timeline of state changes (`Placed day 180 · checked day 181, 182... · filled day 190 at $5.04 · source observed close`), each with a reason, and the fill's executed price and source.
- **Fill receipt:** executed quantity and price, fees, net, and `Open the settlement ticket` linking to the full ticket.
- **Price source badge** next to every price: `Catalog`, `Observed close`, `Provisional estimate`, or `Source unknown - treat as estimate`; click opens a drawer with the constant id, source name, value, unit, observed day and a one-sentence trust note.
- **Lot provenance:** the lot table shows the same small badge beside `Net/unit`, using the projected `priceSourceId`.
- **Empty state:** `No orders working. Place one from a lot card or the market desk.`
- **Primary flow:** open a lot → set target and expiry → read gap, net and never-fills → confirm → read the receipt → watch the Working row → read the fill notice and ticket → review the history.

## Data and server needs

- A typed `WorkingOrderView` with id, commodity, side, quantity, target, expiry, status, last-checked day, fill price and a settlement reference, projected into `SalesDeskView` instead of the `unknown` `parkedOrders` slice (`protocol.ts:1505-1529`).
- Notice-to-order linkage so a fill or expiry updates the row rather than only appending text (`market-system.ts:1681-1832`).
- Per-source as-of day, confidence and a trust sentence on `MarketPriceView` (`protocol.ts:3432-3446`); `priceProvenance` already holds source id, label, confidence and citation (`markets.ts:466-474`, `:530-538`).
- A cancel/edit path in the engine for scheduled limit orders.
- A stop-order tool with trigger and market-fill semantics, if the feature is wanted.
- A settlement ticket reference from the fill's `sellSpotLot` result to the persisted receipt board (`protocol.ts:1513-1514`).
- Partial-fill semantics: a remaining order or an explicit "filled X of Y, order closed" record.

## Accessibility

- Status is always a word plus a shape or icon, never colour alone.
- The orders table is keyboard navigable with explicit row actions reachable by Enter, and Escape closes the source drawer returning focus to the badge through the focus trap (`use-focus-trap.ts:53-57`).
- Prices show the unit and the source on the same line.
- Notifications also exist as a static Inbox/Notices list; no information lives only in a toast (`journal-panel.tsx:907-985`).
- Reduced motion disables the fill flash.
- At 360 px the orders table becomes one labelled card per order and the source drawer a bottom sheet with no horizontal overflow; steppers are currently 40 px, below the 44 px target (`action-inputs.tsx:733-780`); axe has not been run.

## Player mental model and learnability

- **Prerequisites:** the student has sold a lot at spot and understands that a price can be reached later.
- **Likely misconception:** a working order reserves a buyer, or any number on the board is authoritative. The ticket must say it does not reserve a buyer, and every price needs a source badge.
- **First success:** place one limit order, watch it sit Working with its expiry, then read the fill receipt with the executed price and source.
- **Teaching order:** spot sale, limit order, order states, price provenance, then stop orders and editing.
- **Safe practice:** orders can be cancelled with no cash effect, and the ticket previews the target net and the never-fills outcome.

## Usability risks

- **Confusing a working order with a completed sale** - prevention: the status chip uses words and the lot keeps a working-order chip until a fill ticket exists; recovery: the history shows each state change with a reason.
- **Treating a provisional price as executed** - prevention: `Provisional estimate` on the badge wherever the price appears; recovery: the source drawer names the register and the as-of day.
- **Leaving an order stranded past expiry** - prevention: the expiry is visible and warned; recovery: extend, reprice or cancel from the orders panel.
- **Trust risk - a price with no source read as authoritative** - prevention: every price carries a badge, and a missing register entry says `Source unknown - treat as estimate`; recovery: the drawer names the register and the as-of day, or says it cannot.
- **Trust risk - a partial fill read as a full sale** - prevention: the row says `filled 100 of 500 bu` and the remainder is either still working or explicitly closed; recovery: the history records the shortfall reason.

## Emotional experience and pacing

- **Before:** discipline - naming a price and meaning it.
- **During:** patience; the waiting order should feel alive but quiet, with a last-checked stamp rather than a spinner.
- **After:** trust - the fill is a real settlement, or the unfilled order is honest about why.
- **Peak and ending:** the fill notice is the peak; the order history as a clean record is the ending.

## Juice and feedback moments

- **Order placed** (level 1): the row appears Working with target and expiry, and the lot gains its chip; reduced motion: same; sound: none.
- **Fill** (level 3, milestone only): the receipt reveals the executed price and net, and the Working chip becomes Filled; reduced motion: final receipt; sound: one bell, opt-in.
- **Price source badge** (level 1): the badge expands into the drawer with source and as-of day; reduced motion: same; sound: none.

## Open questions

- Do students set the limit too far from the market and then forget the order?
- Is a "no fill engine" state acceptable, or should limits be hidden until fills exist? (Fills exist here, so the question becomes whether the Night-close-only rule is taught.)
- Would a fill-probability hint teach better order pricing, or read as a promise?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every price displays its source and as-of day on request.
- [ ] A provisional estimate is labelled everywhere it appears.
- [ ] An order's full lifecycle is visible, with a reason for every state change.
- [ ] A fill produces a real settlement ticket with itemized fees and net.
- [ ] If fills are not implemented, the UI says so and never shows a fake fill.
- [ ] The same seed produces the same closes and the same fill outcomes.
- [ ] No raw tool name, JSON, register id or lot id appears on the ticket or orders panel; each price reads with its source name and as-of day.
- [ ] The ticket shows the current price with its source, the gap, the estimated net and the never-fills outcome before commitment.
- [ ] Quantity, target price and expiry are bounded, unit-labelled and defaulted, and a stop order states that its fill price can differ from the trigger.
- [ ] A fill ends in an in-dialog receipt linked to the full settlement ticket, and a working order never removes the lot from Holdings.
- [ ] At 360 px the orders panel and source drawer have no horizontal overflow and axe is clean for serious/critical.

## Core dependencies (out of scope)

- The fill engine that matches resting orders against the daily close and settles them (`market-system.ts:1681-1832`).
- Catalog provenance for base prices and the register entries behind the source badges (`markets.ts:466-474`).
- Whether the provisional register actually feeds a quoted price; the badge must reflect the real source.
- Market close recording and order persistence across days.
