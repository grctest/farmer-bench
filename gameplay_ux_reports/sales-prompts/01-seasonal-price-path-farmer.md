# Seasonal price path - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/01-seasonal-price-path-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine already runs a seeded seasonal path (a 4% pre-harvest pulse and a 10% harvest discount around per-crop peak days, `markets.ts:486-487,548-571`) and the Market desk derives a same-day seasonal average and p10-p90 band from earlier closes plus a futures carry advisory, but these sit inside `<details>` rows, there is no seasonal chart or guide, no price alert, no storage-cost projector and no seasonal context in the sale wizard.

## What the prompt asks for

- Make the seasonal shape legible at a glance: pre-harvest premium, harvest discount and the slow drift back.
- Treat today's price as a position against a moving baseline, not "the price".
- Make storing a real trade: seasonal upside against storage cost, shrink, spoilage and cash needs.
- One readable board for every crop and animal product so opportunities compare.
- Reward a plan (sell some early, hold some) over panic-selling the first offer.
- Preserve fairness: the same seed gives the same path, so a lesson can be replayed.
- Surfaces: Price board on the HUD, Market desk, a "Today at the farm" suggestion, tabbed journal, sell dialog, seasonal guide, alerts, lot card and settlement ticket.
- Honest estimates, useful empty states, and keyboard, screen-reader and 360 px support.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game` desks and wizards), Manual (`/play` tool index and forms), AI cockpit (`/ai` transcript and the RunDetail decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Seeded seasonal price path | yes | yes | yes | `seasonalMarketFactor` pulses +4% pre-harvest and -10% at harvest (`markets.ts:486-487,548-571`); the evening close is derived from base × seasonal target (`markets.ts:613-645`). |
| Today's close with day, unit and source | yes | yes | partial | Price board rows (`market-desk.tsx:835-897`), day stamp (`:875-879`), source badge (`:840-848`); the cockpit sees it only as generic tool output. |
| Comparison against the seasonal average | partial | partial | no | `vs seasonal ±% · N-yr avg` text (`market-desk.tsx:413-421`) from `seasonalBaseline` (`market-teach.ts:188-211`), only when an earlier same-day close exists (`market-desk.tsx:407-411`). |
| Seasonal band (p10-p90) | partial | partial | no | Printed inside a `<details>` (`market-desk.tsx:455-461`); computed by `seasonalBand` (`market-teach.ts:225-247`). |
| Price chart with seasonal bands | no | no | no | Only a 120×24 sparkline of recent closes (`market-desk.tsx:294-329,436-441`); no band shading, axis or text summary toggle. |
| Store-versus-sell projector | partial | partial | no | `StoreOrSellCard` (`market-desk.tsx:479-575`) uses futures carry and states what it excludes (`market-teach.ts:81-82`); no storage cost, shrink or spoilage risk. |
| Lot card with a best-window hint | partial | partial | no | `SaleableLots` shows qty, grade, net/unit, haircut, moisture (`market-depth.tsx:55-218`); days held and heating/over-hold flags come from storage (`market-desk.tsx:649-671`); no best-window hint. |
| Sell spot or part of a lot | yes | yes | partial | The guided wizard takes a bounded quantity and shows the remainder (`grain-sale-wizard.tsx:68-81,207-233`); the sale itself is a generic action form. |
| Itemized settlement ticket | yes | yes | partial | `SettlementTicketBoard` groups base, adjustments, memo, fees and net (`market-depth.tsx:451-528`); rows come from `settlementPreview` (`settlement-preview.ts:175-217`). |
| Persisted receipt and journal copy | partial | partial | no | Receipt board with a copy button (`market-depth.tsx:548-618`); the journal keeps turn entries (`journal-panel.tsx:120-150`), not a copy of the ticket. |
| Price alert | no | no | no | No price-alert tool exists in the catalog; only market-rhythm alerts (`market-rhythm.ts:312-334`). |
| Seasonal guide | no | no | no | Records is a flat id list (`records-dialog.tsx:1-80`); no Markets section or season guide. |
| Coach when selling into a known discount | no | no | no | The sale wizard has no seasonal branch (`grain-sale-wizard.tsx:38-286`). |
| Seasonal-window suggestion | no | no | no | The suggestion engine reacts only to an active market event (`suggestions.ts:378-392`). |
| Empty states | partial | partial | n/a | "No saleable lots in storage" (`market-depth.tsx:79`) has no harvest-checklist link; "No commodity prices reported" (`market-desk.tsx:351-353`). |
| Same seed, same path and outcome | yes | yes | yes | Seeded closes (`markets.ts:588-645`); report steps are seeded too (`market-rhythm.ts:71-86`). |

## Gaps

- The seasonal read is a text line inside a details element, below the price row, and disappears when no earlier close exists; nothing explains what the band means (`market-desk.tsx:407-411,455-461`).
- No seasonal ribbon or chart: the only visual is a sparkline with no axes, band or harvest marker (`market-desk.tsx:294-329`).
- The store-or-sell card compares futures carry only, not the grain's own seasonal drift, and explicitly excludes storage cost, basis, fees, shrink and interest (`market-teach.ts:81-82`); spoilage risk is never priced.
- Raw product ids are the primary label on the board, input list, inventory and lot table (`market-desk.tsx:390,744,839,924`; `market-depth.tsx:116`), with the plain name muted or absent.
- The lot card has no best-window hint and no route from a strong seasonal window to a sell or hold action.
- The sale wizard carries lot, quantity and channel but no current close, seasonal position or storage alternative (`grain-sale-wizard.tsx:119-166,207-233`).
- No price alert or marketing-plan surface; `MarketingSignals` prints only an existing plan's status and target count (`market-depth.tsx:710-718`).
- `changeCents` on the board is the difference from the engine base (`observation.ts:4652-4675`), not a seasonal delta, so a spike or report move reads as an ordinary daily change.
- Units can differ per board row and the warning is a footnote (`market-desk.tsx:899-905`), not per-row discipline.
- No stale-quote state: `MarketPriceView` carries only the day (`protocol.ts:2924-2938`) and the board never marks a quote stale.
- "No saleable lots in storage" is a dead end with no harvest checklist (`market-depth.tsx:76-80`).

## Proposed UX

- **Price board row.** A compact season ribbon (small SVG arc with the harvest trough marked) beside the close; the delta chip reads `+6% vs seasonal`; one sentence in words ("Near the harvest low: buyers are not paying up yet"). Still one row per commodity, no new panel.
- **Commodity drawer.** Opens from the row: close line, seasonal median and p10-p90 band across the year, harvest window shaded, today marked; a text summary and data-table toggle sit under the chart; source badge and as-of day in the header.
- **Lot card.** A `Best window` chip derived from the band (worded as a tendency), days held, and the existing `holdingWindowExceeded`/`siloHeatingRisk` flags as plain warnings.
- **Sell dialog.** One context line above the quantity: `Corn $4.82 · -6% vs seasonal · harvest window`. Add a `bu`/`%` toggle with the remainder always visible; today the wizard has only a number input.
- **Store-or-sell projector.** Two columns on one scale: `Sell today: $X net` and `Store N days: est. $Y net`, with lines for seasonal drift, storage cost, shrink and a spoilage-risk pill; the worst case sits beside the expected case and both carry an `estimate` label.
- **Coach card.** Once per window when a sale lands in a known discount: "You are selling into the harvest discount. Sell anyway | See the seasonal guide".
- **Season guide.** One sheet opened from the Market desk, not a new global tab: per-crop peak days, typical premium/discount and one sentence of why, with provenance.
- **Alerts.** A target-price alert creates a Deadline row with the enabling Sell button instead of a separate inbox.
- **Primary flow.** Notice ribbon → open commodity → read band and sentence → anchor lot → compare sell/store → confirm with preview → read ticket → set an alert. The board stays behind every step.
- **Empty states.** "No grain to sell yet" links to the harvest checklist; "No price history for this commodity" says closes appear after the first evening.

## Data and server needs

- Project the seasonal reference per commodity and day (profile peak days plus the 4%/10% pulses) so the ribbon can draw before a year of closes exists; the desk today has only bounded realized closes (`observation.ts:3191-3207`).
- Widen `recentCloses` beyond `MAX_DESK_ARRAY` or add a per-commodity seasonal summary; the current slice may not cover the same calendar day.
- Storage cost per unit-day, shrink and spoilage risk from the storage projection; `StorageLotView` already carries moisture, storage loss, holding window and heating flags (`protocol.ts:1441-1481`).
- A price-alert record and tool, and its deadline projection.
- A season-guide projection from the catalog price profiles (`markets.ts:340-459`) with provenance.
- Sale-preview fields for current close and seasonal position, so the dialog never re-prices client-side.
- Separate `changeCents` provenance from spike/report moves, or label it "vs base" everywhere.

## Accessibility

- The season ribbon needs a text/table equivalent and must never rely on colour; up/down chips pair an arrow with a word, as `position.label` already does (`market-teach.ts:114-118`).
- The chart is supplementary: a one-line summary and a data-table toggle are the primary reading path.
- Every price shows its unit, grouped thousands and a consistent cents format; the lot table repeats the unit in its header.
- Keyboard path: board row → commodity drawer → lot → sell dialog → Review → receipt; visible focus, Escape closes with a discard guard, focus returns to the lot row.
- Reduced motion disables chart tweening and ribbon pulses; the sparkline stays static.
- Plain-language mode defines basis, shrink and dockage on first use (terms exist in `glossary.ts:130-137,404`).
- At 360 px the chart collapses to summary plus table, sell columns stack without horizontal overflow, steppers keep 44 px targets, and axe is clean for serious/critical.
- The chart's accessible name includes the seasonal position words, not only the line colour.

## Player mental model and learnability

- **Prerequisites:** the student knows prices move and that grain can be stored or sold.
- **Likely misconception:** today's price is the price. The ribbon and `vs seasonal` line must show a position against a baseline, not a verdict.
- **First success:** sell one lot into a strong seasonal window with the band visible and the ticket itemized.
- **Teaching order:** read the board, anchor a lot, sell spot, compare store versus sell, use partial lots and channels, then alerts and a marketing plan.
- **Safe practice:** the first week uses one commodity and one lot; the projector is labelled an estimate and can be reopened with different assumptions without committing.

## Usability risks

- **Selling in the wrong unit** - prevention: every lot repeats its unit and the board warns when units differ (`market-desk.tsx:899-905`); recovery: the channel list names buyers that accept it.
- **Acting on a stale quote** - prevention: an as-of day and a stale badge on the row; recovery: refresh before the order, and a stale quote can never settle.
- **Reading the store-versus-sell delta as a promise** - prevention: both columns carry `estimate`, the assumptions list and a risk pill; recovery: the receipt after a sale shows settled lines only.
- **A missing close read as $0.00** - prevention: "no price yet - closes appear after the first evening" with a disabled, explained Sell; recovery: the empty state links to the harvest checklist.
- **Trust risk - the band read as a forecast** - prevention: label it "p10-p90 of past closes, not a forecast" with the sample count; recovery: the post-sale note compares the sale with the seasonal position.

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
- [ ] Quantity is bounded by the lot, the bu/% toggle shows the remainder, and a missing close shows "no price yet" with a disabled, explained action.
- [ ] Every sale ends in an in-dialog receipt with the seasonal note, and `Do another` resets the form.
- [ ] At 360 px the board and dialog have no horizontal overflow and axe is clean for serious/critical.

## Core dependencies (out of scope)

- The seeded mean-reverting path and seasonal factor that set the evening close (`markets.ts:548-645`); the UI can display them but cannot create them.
- Storage cost, shrink and spoilage models that feed the projector.
- Catalog base prices and volatility; the board shows provenance instead of hard-coded numbers.
- If the engine publishes no daily close for a commodity, the board must say "no price yet" rather than invent one.
