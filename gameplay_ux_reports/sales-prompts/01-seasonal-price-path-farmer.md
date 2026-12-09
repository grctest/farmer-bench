# Seasonal price path - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/01-seasonal-price-path-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - the engine already stores a seasonal price path and can quote and sell a lot, but the dashboard never shows the seasonal position, a price board or a store-versus-sell projection, so the player can sell without being able to see what they are selling into.

## What the prompt asks for

- A price board that makes the seasonal shape legible: pre-harvest premium, harvest discount, slow drift back.
- Teaching that today's price is a moving baseline, not "the price".
- Storing grain as a real trade: seasonal upside versus storage cost, shrink, spoilage and cash need.
- One readable board across crops and animal products.
- Rewarding a plan (sell some, hold some) over panic-selling.
- Seed-stable price paths so a lesson can be replayed.
- Per-commodity deltas against a seasonal band, a plain-language sentence and a source/as-of badge.
- A sell dialog that previews gross, basis, fees and net now versus an estimated net if stored N days, labelled as an estimate.
- A settlement ticket that itemizes quantity × price, basis, grade/moisture adjustment, fees and net.
- Alerts, partial-lot sales, a seasonal guide and empty states.
- After a sale: a journal line and an Inbox copy of the ticket.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Seasonal price board with band and delta | no | no | no | No component reads `context.observation.market`; `Hud` only shows day, cash, debt, NAV and weather (`components/game/farm-summary.tsx#Hud`). |
| Commodity detail with history chart | no | no | partial | `RunDetail` replay can dump raw observation JSON (`islands/RunDetail.tsx:422`); no chart uses the existing `components/ui/chart.tsx`. |
| Sell a lot with a preview | partial | partial | partial | Guided `sell` chore (`game/action-catalog.ts#DEFINITIONS`) with `ActionDialog`; Manual `sell_product`/`sell_spot` through `SchemaForm` and `PreviewResults`; AI only through job logs and transcript. |
| Lot card with grade, moisture, value, days held | no | partial | no | Inventory rows show only product id, quantity, value and lot count (`components/play/holdings-card.tsx#inventoryRows`); `TurnContext.inventory` aggregates lots in `sessions/observation.ts#buildTurnContext`. |
| Store grain from a lot card | no | partial | no | No storage chore in the guided catalog; bin tools only appear as generic specialist forms in `ToolIndexDialog`/tool browser. |
| Store-versus-sell projector | no | no | no | No component computes or displays a projected net. |
| Price alert creation and firing | no | no | no | `AlertList` is read-only (`components/play/evidence-lists.tsx#AlertList`); no creation control exists. |
| Seasonal guide | no | no | no | No market reference page; `RecordsDialog` lists entity ids only. |

## Gaps

- `TurnContext.inventory` is an aggregate of product, unit, quantity, value and lot count; grade, moisture, test weight, storage days and bin are dropped, so no lot card can show them without a new projection.
- The full observation (including `market`) is delivered to the client as `TurnContext.observation` but nothing renders it; `RecordsDialog` also skips the market section (`sessions/records.ts` `SKIP_KEYS`).
- The sell flow is a generic schema form plus an envelope preview (`PreviewResult` = code, changed sections, flat details), not a settlement ticket with itemized deductions.
- The journal is client-local and capped at 100 entries (`game/language.ts#JOURNAL_LIMIT`); there is no Inbox copy of a sale ticket and nothing survives a different browser.
- The Shop lists product names and categories with no price column (`components/game/shop-dialog.tsx`), so the input side of a margin decision is also invisible.
- No guided suggestion ever reads the market: `game/suggestions.ts#buildSuggestions` only looks at fields, herds, alerts and deadlines.

## Proposed UX

- **Market desk** as a new dialog from the top bar next to Shop/Records (`MarketDeskDialog`), with tabs **Price board**, **Sell**, **Orders**, **Season guide**. Reuse the `Card`/`Badge`/`Tabs` primitives already in `components/ui/`.
- **Price board tab.** One row per commodity: name, today's close with unit, a season ribbon (pre-harvest peak, harvest trough, today marker), a delta chip against the seasonal average (`+6% vs seasonal`) with arrow plus word, and one sentence ("Near the harvest low: buyers are not paying up yet"). Sort by absolute delta.
- **Commodity detail.** Selecting a row opens a drawer with a line chart of `closeHistory` plus a shaded seasonal band, a text summary, a data-table toggle, and a source badge (`priceProvenance.sourceLabel · as of day N`).
- **Sell flow.** From a lot row (Holdings inventory or the Sell tab): `SellLotDialog` with quantity slider in bu or %, buyer select, and two columns - "Sell today: $X net" and "Store N days: expected $Y net". The second column breaks out seasonal drift, storage cost, shrink and a spoilage-risk pill, and is always labelled "estimate, not a promise".
- **Confirm.** The dialog summarizes gross, basis, grade/moisture adjustment, fees and net; confirming submits the existing sale call and shows a settlement ticket with the same lines.
- **After.** The ticket is appended to the journal (money category) and to the Inbox with a link back to the lot.
- **Alerts.** A "Set a price alert" action on the commodity drawer (target, direction), listed in the Deadline tab with the enabling sell button.

Primary flow: open Market desk → scan deltas → open corn → see seasonal position and source → pick lot → compare sell versus store → preview → confirm → read ticket in journal/Inbox.

## Data and server needs

- Extend `TurnContext.inventory` in `sessions/observation.ts#buildTurnContext` to per-lot rows: `lotId`, `productId`, `unit`, `quantity`, `valueCents`, `grade`, `moisturePct`, `testWeight`, `storageStructureId`, `daysHeld`.
- Add a `market` projection to `protocol.ts#TurnContext`: `pricesCents`, `priceProfiles` (base price, pre-harvest peak day, harvest peak day, unit), `lastClose`, bounded `closeHistory`, `spikeMultiplier` and `priceProvenance`.
- Add `sellQuotes` per marketable lot from the engine's `spotQuoteForLot`, including unit and deduction lines, or surface `get_market_offers`/`get_market_prices` as first-class context instead of Inbox text.
- Add storage cost/shrink inputs for the projector, or a server-computed projection labelled with its assumptions.
- Keep `redactSeeds` intact in `observation.ts`; the price board must not depend on seed fields.
- In `sessions/manager.ts#captureBatchResult`, attach structured sale facts (price, fees, net) to the inbox entry instead of only `describeData` text.
- Add a `set_price_alert` tool/route if the engine persists alerts; otherwise the alert control stays disabled with an honest reason.

## Accessibility

- The season ribbon needs a text/table equivalent; up/down chips pair an arrow with a word, never colour alone.
- The chart has a one-line text summary and a data-table toggle; keyboard path board → commodity → lot → sell dialog → confirm with visible focus.
- Every price shows its unit with grouped thousands and a consistent cents format (`lib/format.ts#money`).
- Reduced motion disables chart animation and ribbon pulses; the projector's risk pill is a word plus a number.
- Plain-language mode defines basis, shrink and dockage on first use.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The seasonal position of today's price is visible before any sale.
- [ ] The store-versus-sell preview shows its assumptions and never promises a price.
- [ ] The settlement ticket itemizes every adjustment from quote to net.
- [ ] A sale can be made from the keyboard alone and read by a screen reader.
- [ ] Replaying the same seed reproduces the same price path and sale outcome.

## Core dependencies (out of scope)

- The seeded mean-reverting path and seasonal factor that set the evening close (`engine/markets.ts#seasonalMarketFactor`); the UI can display them but cannot create them.
- Storage cost, shrink and spoilage models that feed the projector.
- Catalog base prices and volatility; the board must show a source badge rather than hard-coded numbers.
- A persisted price-alert store and a settlement result that itemizes deductions; if the sale envelope does not carry them, the frontend must not invent them.
