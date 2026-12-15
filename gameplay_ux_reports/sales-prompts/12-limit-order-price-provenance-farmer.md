# Limit orders and price provenance - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/12-limit-order-price-provenance-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - limit orders really work (a parked order is evaluated at the Night close, fills at the authoritative spot quote and settles through the normal sale path, with rejection and expiry notices), and the price board already carries a source badge from the engine's provenance, but there is no order ticket, no orders panel with lifecycle states, no fill receipt, no stop orders and no source drawer - parked orders render as a generic key/value readout.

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
| Place a limit order | partial | partial | partial | `place_limit_order` is a generic catalog action (`action-catalog.ts:897-902`) that parks a scheduled item (`markets.ts:367-424`). |
| Place a stop order | no | no | no | No stop-order tool exists in the markets registry; only the limit order is registered. |
| Order state: working, filled, expired, cancelled, rejected | partial | partial | no | Parked rows carry `crossing`, `dueDay` and the engine quote (`observe-views.ts:1456-1478`); fills and expiries become notices (`market-system.ts:1815-1840`). No state chip exists. |
| Orders panel with rows and actions | partial | partial | no | `Parked orders` is rendered by the generic `EngineSlice` (`market-desk.tsx:1033-1037`, `market-depth.tsx:1090-1106`), showing dotted key/value paths, not rows with verbs. |
| Working-order chip on the lot card | no | no | no | `SaleableLots` has no order chip (`market-depth.tsx:55-200`). |
| Price source badge next to prices | partial | partial | no | The price board shows `sourceId` in a badge with `sourceLabel` as its title (`market-desk.tsx:840-848`); `MarketPriceView` carries source and confidence (`protocol.ts:2924-2943`). |
| Price source drawer with as-of day and trust sentence | no | no | no | No drawer exists; the as-of day is the whole board's `day N`, not per source, and there is no trust sentence. |
| Lot quote provenance | no | no | no | `SaleableLotView.priceSourceId` is projected (`protocol.ts:1089-1090`, `observe-views.ts:1340-1341`) but never rendered in the lot table. |
| Fill creates a settlement ticket | partial | partial | no | A fill calls `sellSpotLot` and appends a notice (`market-system.ts:1822-1840`); no ticket component links to it. |
| Fill/expiry notification in Inbox | partial | partial | no | Notices surface in the journal Notices tab (`journal-panel.tsx:31`); there is no dedicated order notification card. |
| In-dialog receipt with source and "if it never fills" | partial | partial | no | The shared receipt prints money lines (`action-dialog.tsx:907-930`); the parked-order result has no money and no never-fills line. |
| Edit or cancel a working order | no | no | no | No cancel or edit tool is registered for `limit_order` items; `manage_markets` does not remove them (`market-rhythm.ts:48-120`). |
| Order history with states and reasons | partial | partial | no | Notices accumulate in the journal; parked orders vanish once filled or expired, and there is no table with a reason per state.
| Honest "no fill engine" state | yes | yes | n/a | A fill engine exists (`market-system.ts:1694-1840`), so the honest absence state is not needed - but the UI never says that fills happen only at the Night close.

## Gaps

- The order ticket is the generic form: no lot picker bound to the selected lot, no target defaulted to the current close, no stepper, no gap in percent and no expiry picker of open market days (`markets.ts:376-405`).
- No stop order exists in the engine, so the trigger-versus-fill lesson cannot be shown.
- `Parked orders` renders as a dotted-path readout (`market-depth.tsx:1124-1163`), e.g. `parkedOrders[0].crossing: yes`, instead of a row with commodity, quantity, target, expiry, a status word and actions.
- There is no state vocabulary in the UI: the parked slice knows only `crossing` and `dueDay` (`observe-views.ts:1456-1478`), while filled, expired and rejected live only in notice text (`market-system.ts:1790-1840`).
- No chip links a working order to its lot; the lot stays in `SaleableLots` unchanged (`market-depth.tsx:55-200`), so the "order does not reserve a buyer" note has no visual counterpart.
- A fill settles through `sellSpotLot` (`market-system.ts:1822-1833`) but the player gets a notice, not a receipt with executed price, fees, net and a link to the full ticket.
- The price source badge is inert: no drawer, no per-source as-of day, no confidence word, no trust sentence (`market-desk.tsx:840-848`).
- `SaleableLotView.priceSourceId` is projected and dropped (`protocol.ts:1089-1090`).
- No order edit, no cancel, no duplicate warning and no expiry extension (`markets.ts:367-424`).
- The expiry day is a raw number defaulted to today when omitted (`markets.ts:400`), not a picker of open days defaulted 30 days out.
- No Records → Markets → Orders or Price sources surface.
- The AI trace names `place_limit_order` and any error, never the target, the source or the fill (`decision-trace.ts:173-250`).

## Proposed UX

- **Orders strip** at the top of the Market tab: `1 working · 0 filled today · next check tonight`, with the count as a button that filters the orders table.
- **Order ticket** opened from a lot or the desk: lot picker, quantity with the unit and a max, target price defaulted to the current close with a stepper and `3.5% above the close`, an expiry picker of open market days defaulted to 30 days out, and a note: `This order does not reserve a buyer. The lot stays yours until it fills.`
- **Gap line:** `Current $4.82 · target $5.00 · +3.7%` updating live, with `Estimated net at target $2,450` under it.
- **Never-fills line:** `If it never fills, the order expires on day 210 and the lot stays in storage.` repeated on the receipt.
- **Orders table:** one row per order: `Corn · 500 bu · sell at $5.00 · expires day 210 · Working · checked day 205`, with a status chip that is a word plus an icon, and `Edit` / `Cancel` row actions.
- **Order detail:** a timeline of state changes (`Placed day 180 · checked day 181, 182... · expired day 210`), each with a reason, and the fill's executed price and source.
- **Fill receipt:** executed quantity and price, fees, net, and `Open the settlement ticket` linking to the full ticket.
- **Price source badge** next to every price: `Catalog`, `Observed close`, `Provisional estimate`, or `Source unknown - treat as estimate`; click opens a drawer with the constant id, source name, value, unit, observed day and a one-sentence trust note.
- **Lot provenance:** the lot table shows the same small badge beside `Net/unit`, using the projected `priceSourceId`.
- **Empty state:** `No orders working. Place one from a lot card or the market desk.`
- **Primary flow:** open a lot → set target and expiry → read gap, net and never-fills → confirm → read the receipt → watch the Working row → read the fill notice and ticket → review the history.

## Data and server needs

- A typed `WorkingOrderView` with id, commodity, side, quantity, target, expiry, status, last-checked day, fill price and a settlement reference, projected into `SalesDeskView` instead of the `unknown` `parkedOrders` slice (`protocol.ts:1409-1411`).
- Notice-to-order linkage so a fill or expiry updates the row rather than only appending text (`market-system.ts:1815-1840`).
- Per-source as-of day, confidence and a trust sentence on `MarketPriceView` (`protocol.ts:2924-2943`); `priceProvenance` already holds source id, label and confidence (`markets.ts:493-523`).
- A cancel/edit path in the engine for scheduled limit orders.
- A stop-order tool with trigger and market-fill semantics, if the feature is wanted.
- A settlement ticket reference from the fill's `sellSpotLot` result to the persisted receipt board (`protocol.ts:1392-1400`).

## Accessibility

- Status is always a word plus a shape or icon, never color alone.
- The orders table is keyboard navigable with explicit row actions reachable by Enter, and Escape closes the source drawer returning focus to the badge.
- Prices show the unit and the source on the same line.
- Notifications also exist as a static Inbox/Notices list; no information lives only in a toast.
- Reduced motion disables the fill flash (`global.css:216-259`).
- At 360 px the orders table becomes one labelled card per order and the source drawer a bottom sheet with no horizontal overflow; steppers keep 44 px targets; axe must be clean for serious/critical.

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

- The fill engine that matches resting orders against the daily close and settles them (`market-system.ts:1694-1840`).
- Catalog provenance for base prices and the register entries behind the source badges (`markets.ts:493-523`).
- Whether the provisional register actually feeds a quoted price; the badge must reflect the real source.
- Market close recording and order persistence across days.
