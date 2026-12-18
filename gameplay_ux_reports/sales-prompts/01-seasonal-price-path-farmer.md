# Seasonal price path - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/01-seasonal-price-path-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine already runs a seeded seasonal path (a pre-harvest premium pulse and a harvest discount around per-crop peak days, `markets.ts:541-565`, applied in the evening close at `markets.ts:611-634`) and the Market desk derives a same-day seasonal average, a p10-p90 band and a futures carry advisory from earlier closes. But the seasonal read is a text line under each price row, the band sits inside a collapsed `<details>`, and the desk has no seasonal ribbon or chart, no price alert, no storage-cost projector and no seasonal context in the sale wizard.

## What the prompt asks for

- Make the seasonal shape legible at a glance: pre-harvest premium, harvest discount and the slow drift back.
- Treat today's price as a position against a moving baseline, not "the price".
- Make storing a real trade: seasonal upside against storage cost, shrink, spoilage and cash needs.
- One readable board for every crop and animal product so opportunities compare.
- Reward a plan (sell some early, hold some) over panic-selling the first offer.
- Preserve fairness: the same seed gives the same path, so a lesson can be replayed.
- Surfaces: a Price board on the HUD, the Market desk, a "Today at the farm" suggestion when a lot sits in a strong window, the tabbed journal, the sell dialog, a seasonal guide and alerts.
- Honest estimates, useful empty states, and keyboard, screen-reader and 360 px support.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game` desks and wizards), Manual (`/play` tool index and forms), AI cockpit (`/ai` transcript and the RunDetail decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Seeded seasonal price path | yes | yes | yes | `seasonalMarketFactor` is a gaussian pre-harvest premium minus a harvest discount around each crop's peak days (`markets.ts:541-565`); the evening close targets base x seasonal (`markets.ts:611-634`). |
| Today's close with day, unit and source | yes | yes | partial | Price rows carry the close, unit, day and a source badge (`market-desk.tsx:632-702`, day `:682-684`, source `:648-656`); `MarketPriceView` only publishes `day`, not a time (`protocol.ts:3432-3446`). |
| Comparison against the seasonal average | partial | partial | no | `vs seasonal +-x% · N-yr avg` text (`market-desk.tsx:369-417`) from `seasonalBaseline` (`market-teach.ts:187-208`); it needs a same-day close from an earlier year, and `recentCloses` keeps only the last 40 closes (`observation.ts:301,4087-4103`), so it usually reads "not published". |
| Seasonal band (p10-p90) | partial | partial | no | Printed only inside the trend `<details>` (`market-desk.tsx:424-458`), computed by `seasonalBand` (`market-teach.ts:222-244`) from the same bounded closes. |
| Price chart with seasonal bands | no | no | no | The only visual is a 120x24 polyline with no axes, band or harvest marker (`market-desk.tsx:306-341,433`). |
| Store-versus-sell projector | partial | partial | no | `StoreOrSellCard` compares futures carry only (`market-desk.tsx:522-618`) and states "Not included: storage cost, basis, elevator fees, shrink, interest." (`market-teach.ts:83-84`); no spoilage risk. |
| Lot card with a best-window hint | partial | partial | no | `SaleableLots` shows lot, crop, qty, grade, net/unit, haircut, moisture and storage flags (`market-depth.tsx:244-374`; flags from `lot-quality.ts:206-227`); no best-window hint. |
| Sell spot or part of a lot | yes | yes | partial | The wizard bounds quantity to the lot and prints the remainder (`grain-sale-wizard.tsx:72-85,217-239`); confirming opens the generic action form (`:87-101`). |
| Itemized settlement ticket | yes | yes | partial | `SettlementTicketBoard` groups base, adjustments, memo, fees and net with `estimate` badges (`market-depth.tsx:776-836`) from `settlementPreview` (`settlement-preview.ts:201-243`). |
| Persisted receipt and journal copy | partial | partial | no | `SettlementReceiptBoard` lists posted receipts with a copy button (`market-depth.tsx:839-926`); the journal keeps turn entries, not a copy of the ticket. |
| Compare channels | partial | partial | no | `BuyerBoard` with a lot picker (`market-desk.tsx:1269-1299`) ranks buyers by `lot.netQuote x relative standing` (`lot-quality.ts:345-367`); no hauling, fees or shrink. |
| Price alert | no | no | no | No price-alert tool exists in the catalog; the only market alert is the report reminder (`market-rhythm.ts:312-334`). |
| Seasonal guide | no | no | no | Records is a flat id directory ("Every id the farm knows about", `records-dialog.tsx:115-118`); no Markets section or season guide. |
| Coach when selling into a known discount | no | no | no | The sale wizard has no seasonal branch or warning (`grain-sale-wizard.tsx:42-294`). |
| Seasonal-window suggestion | no | no | no | The suggestion engine reacts only to an active market event (`suggestions.ts:381-392`). |
| HUD price card | no | n/a | n/a | The Market desk is a tab inside the Farm Office dialog (`office-dialog.tsx:278`); `GameScreen.tsx` has no market or price card. |
| Empty states | partial | partial | n/a | "No saleable lots in storage" has no harvest-checklist link (`market-depth.tsx:265-266`); "No market closes published yet" explains the missing history (`market-desk.tsx:512-516`). |
| Same seed, same path and outcome | yes | yes | yes | Closes are seeded (`markets.ts:568-642`); the sale settles from the same state. |

## Gaps

- The seasonal read is a small text line below the row, and the band is one level deeper inside the trend details; nothing explains what the band is or warns that it is not a forecast (`market-desk.tsx:403-417,451-458`).
- `recentCloses` is capped at the last 40 closes (`observation.ts:301,4087-4103`), less than one year at one close per day, so `seasonalBaseline`/`seasonalBand` almost never find a same-calendar-day close from an earlier year. The seasonal feature exists but is mostly invisible in a fresh run.
- No seasonal ribbon or chart; the sparkline's accessible name is only "N-point close history" (`market-desk.tsx:328`).
- The store-or-sell card prices futures carry only and explicitly excludes storage cost, basis, fees, shrink and interest (`market-teach.ts:83-84`); spoilage risk is never priced or shown beside it.
- Raw product ids are the primary label on the board, inventory, input list and lot table (`market-desk.tsx:390,647,732-739,1025,1076`; `market-depth.tsx:323-324`), with the plain name muted or absent.
- The lot table has no best-window hint and no route from a strong window to sell or hold.
- The sale wizard carries lot, quantity and channel but no current close, seasonal position or storage alternative (`grain-sale-wizard.tsx:176-291`).
- The wizard's preview does not follow the chosen quantity: `estimateSale(lot)` always prices `lot.quantity` (`sale-estimate.ts:40-41,46,115`), while the subtitle prints the chosen quantity (`grain-sale-wizard.tsx:129`). Selling half a lot still previews the full-lot net.
- There is no buyer choice in the wizard: counterparties are passive badges (`grain-sale-wizard.tsx:272-289`), so "compare channels then sell" is two disconnected steps.
- No price alert or marketing-plan creation; `MarketingSignals` is read-only and shows an existing plan plus advice/forecast provenance (`market-depth.tsx:995-1107`).
- `changeCents` on the board is price minus engine base (`observation.ts:5687-5689`) and is titled "Change vs base price" (`market-desk.tsx:289`), not a seasonal or report delta; a report moves both prices and base (`market-rhythm.ts:217-233`), so its step shows as nothing.
- Units can differ per row and the warning is a footnote (`market-desk.tsx:1196-1202`), not per-row discipline.
- No stale-quote state: `MarketPriceView` carries only the day (`protocol.ts:3432-3446`) and the board never marks a quote stale.
- "No saleable lots in storage" is a dead end with no harvest checklist (`market-depth.tsx:265-266`).
- Two lists on the desk share the accessible name "Commodity prices" (`market-desk.tsx:494,1177`), and the per-row Sell button is named with the raw product id (`market-desk.tsx:694`).
- A zero change renders in the success colour as "+$0.00" (`market-desk.tsx:283-292`), so flat reads as a gain.

## Proposed UX

- **Price board row.** A compact season ribbon (small SVG arc with the harvest trough marked) beside the close; the delta chip reads `+6% vs seasonal`; one sentence in words ("Near the harvest low: buyers are not paying up yet"). Still one row per commodity, no new panel.
- **Commodity drawer.** Opens from the row: close line, seasonal median and p10-p90 band across the year, harvest window shaded, today marked; a text summary and data-table toggle sit under the chart; source badge and as-of day in the header.
- **Lot card.** A `Best window` chip derived from the band (worded as a tendency), days held, and the existing `holdingWindowExceeded`/`siloHeatingRisk` flags as plain warnings.
- **Sell dialog.** One context line above the quantity: `Corn $4.82 · -6% vs seasonal · harvest window`. Add a `bu`/`%` toggle with the remainder always visible, and re-price the ticket from the chosen quantity (today it prices the full lot).
- **Buyer step.** Move the buyer comparison into the wizard so a channel is chosen on net, not on a hidden default.
- **Store-or-sell projector.** Two columns on one scale: `Sell today: $X net` and `Store N days: est. $Y net`, with lines for seasonal drift, storage cost, shrink and a spoilage-risk pill; the worst case sits beside the expected case and both carry an `estimate` label.
- **Coach card.** Once per window when a sale lands in a known discount: "You are selling into the harvest discount. Sell anyway | See the seasonal guide".
- **Season guide.** One sheet opened from the Market desk, not a new global tab: per-crop peak days, typical premium/discount and one sentence of why, with provenance.
- **Alerts.** A target-price alert creates a Deadline row with the enabling Sell button instead of a separate inbox.
- **Primary flow.** Notice ribbon -> open commodity -> read band and sentence -> anchor lot -> compare sell/store -> confirm with preview -> read ticket -> set an alert. The board stays behind every step.
- **Empty states.** "No grain to sell yet" links to the harvest checklist; "No price history for this commodity" says closes appear after the first evening.

## Data and server needs

- Project the seasonal reference per commodity and day (profile peak days plus the premium/discount pulses) so the ribbon can draw before a year of closes exists; `seasonalMarketFactor` is already exported (`markets.ts:541-565`) but nothing projects it.
- Widen `recentCloses` beyond `MAX_DESK_ARRAY` or add a per-commodity seasonal summary; the current 40-close slice cannot cover the same calendar day from an earlier year (`observation.ts:301,4087-4103`).
- Storage cost per unit-day, shrink and spoilage risk from the storage projection; `StorageLotView` already carries moisture, storage loss, holding window and heating flags (`protocol.ts:1550-1589`).
- A price-alert record and tool, and its deadline projection.
- A season-guide projection from the catalog price profiles with provenance.
- Sale-preview fields for current close and seasonal position, so the dialog never re-prices client-side.
- Separate `changeCents` provenance from spike/report moves, or label it "vs base" everywhere.

## Accessibility

- The season ribbon needs a text/table equivalent and must never rely on colour; up/down chips pair a word with the number, as `pricePosition.label` already does (`market-teach.ts:96-121`).
- The chart is supplementary: a one-line summary and a data-table toggle are the primary reading path.
- Every price shows its unit, grouped thousands and a consistent cents format; the lot table repeats the unit in its header.
- Keyboard path: board row -> commodity drawer -> lot -> sell dialog -> Review -> receipt; visible focus, Escape closes with a discard guard, focus returns to the lot row.
- Reduced motion disables chart tweening and ribbon pulses; the sparkline stays static.
- Plain-language mode defines basis, shrink and dockage on first use (`glossary.ts` holds the terms).
- At 360 px the chart collapses to summary plus table, sell columns stack without horizontal overflow, steppers keep 44 px targets, and axe is clean for serious/critical.
- The chart's accessible name includes the seasonal position words, not only the line colour; the two "Commodity prices" lists get distinct names.

## Player mental model and learnability

- **Prerequisites:** the student knows prices move and that grain can be stored or sold.
- **Likely misconception:** today's price is the price. The ribbon and `vs seasonal` line must show a position against a baseline, not a verdict.
- **First success:** sell one lot into a strong seasonal window with the band visible and the ticket itemized.
- **Teaching order:** read the board, anchor a lot, sell spot, compare store versus sell, use partial lots and channels, then alerts and a marketing plan.
- **Safe practice:** the first week uses one commodity and one lot; the projector is labelled an estimate and can be reopened with different assumptions without committing.

## Usability risks

- **Selling in the wrong unit** - prevention: every lot repeats its unit and the board warns when units differ (`market-desk.tsx:1196-1202`); recovery: the channel list names buyers that accept it.
- **Acting on a stale quote** - prevention: an as-of day and a stale badge on the row; recovery: refresh before the order, and a stale quote can never settle.
- **Reading the store-versus-sell delta as a promise** - prevention: both columns carry `estimate`, the assumptions list and a risk pill; recovery: the receipt after a sale shows settled lines only.
- **A missing close read as $0.00** - prevention: "no price yet - closes appear after the first evening" with a disabled, explained Sell; recovery: the empty state links to the harvest checklist.
- **Trust risk - the band read as a forecast** - prevention: label it "p10-p90 of past closes, not a forecast" with the sample count; recovery: the post-sale note compares the sale with the seasonal position.
- **A preview that prices the full lot while the subtitle says half** - prevention: recompute the ticket from the bounded quantity and show the remainder beside it; recovery: the receipt repeats the settled quantity.

## Emotional experience and pacing

- **Before:** curiosity about the market and mild greed.
- **During:** tension while holding, satisfaction while planning, a pang at a low sale.
- **After:** pride at a planned sale; learning, not shame, after a bad one.
- **Peak and ending:** the settlement ticket is the peak; the season recap comparing planned versus actual sales is the ending. Remove regret-baiting over a price that moved after the sale.

## Juice and feedback moments

- **Price board update** (level 2): the delta chip flips with the close and the ribbon marker moves; reduced motion: static values with an updated timestamp; sound: none.
- **Settlement ticket** (level 3 at a Guided Farm milestone, level 1 in Manual, 0-1 in the cockpit): line items reveal in order and the net counts; reduced motion: all lines visible; sound: one coin, opt-in.
- **Stale quote** (level 1): the row desaturates with an age label; reduced motion: same; sound: none.
- **Alert fires** (level 2): the deadline row enters with the enabling Sell button; reduced motion: static row; sound: one soft ping, opt-in.

## Open questions

- Do students learn more from a full price chart or from a small ribbon with one sentence?
- Should a sale at the seasonal low be followed by a "plan next year" prompt, or is that nagging?
- Is partial-lot selling understood without a worked example?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The seasonal position of today's price is visible before any sale.
- [ ] The store-versus-sell preview shows its assumptions and never promises a price.
- [ ] The settlement ticket itemizes every adjustment from quote to net.
- [ ] A sale can be made from the keyboard alone and read by a screen reader.
- [ ] Replaying the same seed reproduces the same path and sale outcome.
- [ ] No raw tool name, JSON or commodity id appears on the board, lot card or sell dialog.
- [ ] The sell dialog shows the current quote and seasonal position next to the quantity choice and the deal before commitment.
- [ ] Quantity is bounded by the lot, the bu/% toggle shows the remainder, the preview equals the chosen quantity, and a missing close shows "no price yet" with a disabled, explained action.
- [ ] Every sale ends in an in-dialog receipt with the seasonal note, and `Do another` resets the form.
- [ ] At 360 px the board and dialog have no horizontal overflow and axe is clean for serious/critical.

## Core dependencies (out of scope)

- The seeded mean-reverting path and seasonal factor that set the evening close (`markets.ts:541-642`); the UI can display them but cannot create them.
- Storage cost, shrink and spoilage models that feed the projector.
- Catalog base prices and volatility; the board shows provenance instead of hard-coded numbers.
- If the engine publishes no daily close for a commodity, the board must say "no price yet" rather than invent one.
