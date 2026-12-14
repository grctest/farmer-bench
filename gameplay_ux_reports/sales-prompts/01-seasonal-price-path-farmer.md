# Seasonal price path - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/01-seasonal-price-path-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Market desk already has a commodity price board, a close-history position line, a futures-carry "store or sell" card and an itemized guided-sale estimate, but the seasonal shape is invisible (no band, no "vs seasonal" delta), the store-versus-sell projector has no storage cost, shrink or spoilage math, and there is no price alert or seasonal guide.

## What the prompt asks for

- A price board that makes the seasonal shape legible at a glance: pre-harvest premium, harvest discount, slow drift back.
- Teaching that today's quote is a position against a moving baseline, not "the price".
- Storing grain as a real trade: seasonal upside versus storage cost, shrink, spoilage and cash need.
- One readable board across crops and animal products so opportunities compare.
- Rewarding a plan (sell some, hold some) over panic-selling on the first offer.
- Seed-stable price paths so the same lesson can be replayed.
- Per-commodity delta chips against the seasonal average, a one-sentence read and a source/as-of badge.
- A sell dialog that previews gross, basis, fees and net now versus an estimated net if stored N days, labelled as an estimate.
- A settlement ticket that itemizes quantity × price, basis, grade or moisture adjustment, fees and net.
- Alerts, partial-lot sales, channel comparison, a seasonal guide and honest empty states.
- After a sale, a journal line and an Inbox copy of the ticket, with every dollar attributed.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game`), Manual (`/play`), AI cockpit (`/ai`).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Seasonal band and "vs seasonal" delta | no | no | no | `Change` compares to `basePricesCents`, a day-over-day base (`components/game/market-desk.tsx:248`, `sessions/observation.ts:1069`); `pricePosition` says "vs base" (`game/market-teach.ts:88`). |
| Commodity detail with history chart | no | no | no | `SeasonPositionCard` prints latest close, range and point count as text (`market-desk.tsx:269`); `recentCloses` is already projected (`observation.ts:696`); `components/ui/chart.tsx` is unused by the desk. |
| Store-versus-sell projector with assumptions | partial | partial | no | `StoreOrSellCard` reads the futures curve only and its `NOT_INCLUDED` line admits storage cost, basis, fees, shrink and interest are missing (`market-teach.ts:75`, `market-desk.tsx:337`). |
| Lot card with grade, moisture, days held, best window | partial | partial | no | `SaleableLots` shows grade, moisture, net/unit and haircut (`market-depth.tsx:52`); days held and storage risk appear only inside the quality disclosure (`market-desk.tsx:493`); no best-window hint. |
| Sell with itemized ticket | partial | partial | partial | Guided `estimateSale` shows base, one combined haircut, net quote and gross (`game/sale-estimate.ts:13`); `ActionDialog` itemizes preview details when the engine supplies them (`components/game/action-dialog.tsx:265`). |
| Partial-lot sale with remainder | partial | partial | no | The guided wizard prefills the whole lot quantity (`grain-sale-wizard.tsx:50`); no slider, unit toggle or remainder line. |
| Price alert creation and firing | no | no | no | `AlertsTab` is read-only (`journal-panel.tsx:346`); no alert action exists in the catalog. |
| Seasonal guide | no | no | no | `RecordsDialog` is a flat id list (`records-dialog.tsx:29`); no market reference page. |
| Coach card before selling into a discount window | no | no | no | Nothing in the client reads a seasonal factor, so nothing can warn. |
| Attribution after the sale | no | no | no | `describeFarmDelta` reports cash, messages, alerts and deadlines only (`game/feedback.ts:69`). |

## Gaps

- The card titled "Season position" contains no seasonal data: it is a day-over-day comparison plus a close-trend sentence (`market-desk.tsx:269`, `market-teach.ts:88`). Rename or fill it - the current label teaches the wrong model.
- The season ribbon, seasonal average line and pre-harvest/harvest shading do not exist, although realized closes already reach the client (`observation.ts:696`). With a seasonal factor on the wire, the ribbon and chart are pure frontend work.
- `StoreOrSellCard` never takes a lot, a quantity or N days, so it cannot answer "what if I store this lot?"; it answers "what does the futures curve imply?". `NOT_INCLUDED` is honest but leaves the player with no net dollars.
- `SaleableLots` hides days held and heating risk one disclosure down (`market-depth.tsx:101`), and no row carries a "best window" derived from a band.
- `estimateSale` collapses grade, moisture and standing into one haircut line (`sale-estimate.ts:19`), so the guided ticket cannot separate basis from fees from moisture.
- The guided wizard sells the whole lot (`grain-sale-wizard.tsx:50`); partial sales exist only if the underlying form exposes a quantity field, with no remainder preview.
- Alerts are read-only (`journal-panel.tsx:346`) and the catalog has no price-alert chore; `market-reports` (`action-catalog.ts:542`) is the only market-rhythm entry.
- The coach card has no data source; the seasonal factor is engine-only (`farmbench/engine/markets.ts:547`).
- Post-sale attribution stops at a cash delta (`feedback.ts:69`); nothing says which part was seasonal discount, basis or fees.
- The Input prices card reads the commodity close table, not the input market (`market-desk.tsx:119`), so it always renders "No fuel, seed, or fertilizer prices reported" even when input quotes exist.

## Proposed UX

- Keep the Market desk's chips row and add exactly three surfaces, in this order: a **Market board** (renamed Price board), a **Lot projector** that opens from a lot row, and a **Commodity drawer**. Do not add a fifth panel.
- **Market board row:** `Corn  $4.82  ▲ +6% vs seasonal` plus a 64×12 SVG season ribbon (last closes as a line, seasonal band shaded, a dot for today) and one plain sentence under it: "Near the harvest low: buyers are not paying up yet." The row keeps a separate muted `+$0.04 vs yesterday` only in the drawer, never merged into the seasonal chip.
- **Commodity drawer** (right sheet, one commodity): chart with the seasonal average line and shaded pre-harvest/harvest bands, a source badge "Engine close · day 214 · seeded path", a "what moves this" list (report days, spikes, supply shocks), a data-table toggle and a one-line text summary.
- **Lot projector:** select a lot row, then two columns: "Sell today: $5,784 net" and "Store 30 days: ~$6,012 net". The store column lists each assumption as a line: seasonal drift, storage cost, shrink in bushels, interest or opportunity cost, and a spoilage-risk pill (low / medium / high). Footer: "Estimate, not a promise. Not modelled: basis change." A "Compare 60 days" toggle shows a second horizon.
- **Sell dialog:** ticket with quantity × engine price, basis, grade discount, moisture discount, each fee, net; a quantity field with a bu/% toggle and a live line "Remainder: 812 bu stays in bin 3"; the once-per-window coach "You are selling into the harvest discount. Harvest discount: -$0.31/bu." with "Sell anyway" and "See the season guide".
- **After the sale:** the journal line "Sold 1,200 bu corn · $5,784 net · $0.31/bu below the seasonal average" with an optional "Plan next year's sales" note, and the Inbox copy of the ticket.
- **Price alert:** a compact form in the drawer (commodity, direction, target, expiry). Firing lands in the Deadline tab with an enabling Sell button, not in a toast that disappears.
- **Season guide:** a read-only per-crop table (planting window, pre-harvest peak, harvest low, storage-risk months, why) under Records → Markets.

## Data and server needs

- `MarketPriceView` or `desks.market` should carry `seasonalFactor`, `seasonalAverageCents`, band low/high, and the profile peak days from `seasonalMarketFactor` and the catalog price profiles (`farmbench/engine/markets.ts:340`, `:547`). The client must never recompute the seasonal factor.
- Keep `desks.market.recentCloses` (`observation.ts:696`) and state its as-of day in the drawer; the 40-close cap is enough for a ribbon.
- A store-versus-sell read: either an engine preview returning net for N days with cost, shrink, spoilage and interest lines, or `storageCostCentsPerDay`, `projectedShrinkPct` and `spoilageRisk` on `SaleableLotView` (`protocol.ts:647`) so the projector can show real assumptions.
- Add `daysHeld`, `storageStructureId` and a best-window hint to `SaleableLotView`; the storage desk already has the first two (`market-desk.tsx:493`).
- Price-alert entity plus create/cancel tools; project into `context.alerts` and `context.deadlines`.
- Stop skipping the market section in `sessions/records.ts` so the season guide can read engine records.
- Settlement tickets need basis, grade/moisture and fee lines as separate engine fields; `settlementPreview` already groups them when present (`game/settlement-preview.ts:36`).

## Accessibility

- Keyboard path: Market tab → board row (Enter) → drawer → lot row → projector → Sell → confirm; Escape closes one layer and returns focus to the row that opened it.
- The ribbon is never colour-only: arrow + word + number, plus a data-table toggle; the chart carries a one-line summary and a caption.
- Every money value is `tabular-nums` with unit and cents (`$4.82/bu`), thousands grouped; quantities show `bu` or `%` explicitly.
- Reduced motion disables ribbon pulse and number roll-ups; the ticket appears with all lines visible.
- Plain-language mode links basis, shrink and dockage to `GLOSSARY` from the dialog (`glossaryTermsIn`, `action-dialog.tsx:115`).

## Player mental model and learnability

- **Prerequisites:** the student knows grain can be sold or stored and that prices move day to day.
- **Likely misconception:** "the price" is today's quote. The ribbon must place today's number inside a band so it reads as a position, not a verdict.
- **First success:** sell one lot in a strong window with the band visible and a fully itemized ticket.
- **Teaching order:** ribbon and sentence, then the drawer, then a spot sale, then the projector, then partial lots and channels, then alerts and the marketing plan.
- **Safe practice:** the first week is one commodity and one lot; the projector is labelled an estimate and can compare two horizons.

## Usability risks

- **Selling in the wrong unit** (bu vs bunch vs cwt) - prevention: the unit repeats in the row, dialog title and ticket; recovery: the channel list names which buyers accept it.
- **Acting on a stale quote** - prevention: as-of day plus a stale badge when the close predates the current phase; recovery: refresh before ordering, and the engine refuses a stale price.
- **Reading the store delta as a promise** - prevention: "estimate, not a promise", the assumptions table and a worst-case line; recovery: the spoilage-risk pill and the journal's actual result.
- **A percent slider mistaken for bushels** - prevention: a bu/% toggle with the unit always rendered and the remainder shown; recovery: undo before confirmation.

## Emotional experience and pacing

- **Before:** curiosity and mild greed as the ribbon shows a strong window.
- **During:** tension while holding, calm while planning; the decision screen stays visually quiet.
- **After:** pride for a planned sale; learning, not shame, after a low one.
- **Peak and ending:** the itemized ticket is the peak; the season recap comparing planned versus actual sales is the ending.

## Juice and feedback moments

- **Price board update** (level 2): the delta chip flips and the ribbon dot moves with the new close; reduced motion: static values with an updated timestamp; sound: none.
- **Settlement ticket** (level 3, milestone sale only): line items reveal in order and the net counts to the exact settled value; reduced motion: all lines visible; sound: one coin, opt-in, skipped on a loss.
- **Stale quote** (level 1): the card desaturates and shows its age; reduced motion: same; sound: none.
- **Alert fires** (level 2): the deadline row enters with the enabling Sell button; reduced motion: static row; sound: one soft ping, opt-in.

## Open questions

- Does a small ribbon with one sentence teach seasonal position better than a full chart in the first week?
- Is "store N days" the right question, or should the projector ask for a target price and solve for days?
- Does a post-sale "plan next year" note help, or does it read as nagging after a bad sale?

## Acceptance criteria

- [ ] A student can sell a lot without reading JSON or a tool name.
- [ ] Every sale has a preview and a confirmation before it is dispatched.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The seasonal position of today's price is visible before any sale, with a text alternative.
- [ ] The store-versus-sell preview lists its assumptions and never promises a price.
- [ ] The settlement ticket itemizes every adjustment from quote to net.
- [ ] A sale can be made from the keyboard alone and read by a screen reader.
- [ ] A price alert can be created, seen firing, and used to sell.
- [ ] Replaying the same seed reproduces the same path and the same sale outcome.

## Core dependencies (out of scope)

- The seeded mean-reverting path and seasonal factor that actually set the evening close (`farmbench/engine/markets.ts:574`, `:547`); the UI can display them but cannot create them.
- Storage cost, shrink and spoilage models that feed the projector (`farmbench/engine/storage-logistics.ts`).
- Catalog base prices and volatility; the board shows provenance (`priceProvenance`) instead of hard-coded numbers.
- If the engine exposes no daily close for a commodity, the board must show "no price yet" rather than invent one.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The card titled "Season position" contains no seasonal data: it is a day-over-day comparison plus a close-trend sentence (`market-desk.tsx:269`, `market-teach.ts:88`). Rename or fill it - the current label teaches the wrong model.
  - The season ribbon, seasonal average line and pre-harvest/harvest shading do not exist, although realized closes already reach the client (`observation.ts:696`). With a seasonal factor on the wire, the ribbon and chart are pure frontend work.
  - `StoreOrSellCard` never takes a lot, a quantity or N days, so it cannot answer "what if I store this lot?"; it answers "what does the futures curve imply?". `NOT_INCLUDED` is honest but leaves the player with no net dollars.
  - `SaleableLots` hides days held and heating risk one disclosure down (`market-depth.tsx:101`), and no row carries a "best window" derived from a band.
  - `estimateSale` collapses grade, moisture and standing into one haircut line (`sale-estimate.ts:19`), so the guided ticket cannot separate basis from fees from moisture.
  - The guided wizard sells the whole lot (`grain-sale-wizard.tsx:50`); partial sales exist only if the underlying form exposes a quantity field, with no remainder preview.
  - Alerts are read-only (`journal-panel.tsx:346`) and the catalog has no price-alert chore; `market-reports` (`action-catalog.ts:542`) is the only market-rhythm entry.
  - The coach card has no data source; the seasonal factor is engine-only (`farmbench/engine/markets.ts:547`).
  - Post-sale attribution stops at a cash delta (`feedback.ts:69`); nothing says which part was seasonal discount, basis or fees.
  - The Input prices card reads the commodity close table, not the input market (`market-desk.tsx:119`), so it always renders "No fuel, seed, or fertilizer prices reported" even when input quotes exist.
- **Verification:** Wave audit 2026-12-13; spot-checked in source: the Market desk position card and `market-teach.ts` exist; no seasonal band or ribbon surface was found in the desk.
