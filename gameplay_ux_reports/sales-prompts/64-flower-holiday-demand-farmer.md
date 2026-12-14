# Holiday flower demand - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/64-flower-holiday-demand-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The engine already carries the holiday demand pulses in the flower price profiles, publishes a market close history, enforces a per-crop demand cap and per-channel daily capacity, and prices bunches through the florist ladder; but the dashboard has no price chart or holiday markers, no forecast band tied to the seasonal path, no capacity strip, no held-stock value comparison and no vase-life countdown on the lot, so the timing skill the prompt asks for is invisible.

## What the prompt asks for

- Price discovery as a skill: a readable price chart with holiday markers, a forecast band and the actual evening close.
- Timing that matters: cut and bunch decisions lead or lag the peak, and the player can see the window.
- Capacity as a real ceiling: a daily bunch meter caps how much of a spike can be captured.
- Perishability as a fair consequence: unsold holiday stock visibly wilts and is written down, not silently kept at full value.
- An honest market: a player-entered price is ignored and the engine quote settles.
- Guided Farm: a Flower Market card with a mini sparkline and holiday badges, a Season Planner and suggestion cards.
- Manual: Markets > Price chart and direct sale, plus Holdings for held lots.
- AI cockpit: the price path the model read, its cut and sale calls, and the realized outcome.
- Warnings for cutting late, capacity full and low vase days; a realized-versus-forecast receipt; itemized spoiled-stock losses.
- A holiday calendar, price chart, capacity strip, held stock panel, sales planner and empty state.
- Keyboard path, chart text summary and table view, pattern-plus-label forecast bands, spoken vase countdowns and reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Holiday demand reflected in price | partial | partial | no | Seasonal peaks `markets.ts:441-455` (cut flowers day 45/250, sunflower flowers day 130/215); price board `market-desk.tsx:604-638` |
| Price chart with holiday markers | no | no | no | Closes are a text line only `market-desk.tsx:309-321`; close shape `protocol.ts:1099-1103` |
| Forecast band separated from closes | partial | partial | no | Advice signal with `errorBand` `protocol.ts:745-758` rendered as `value ± band` `market-depth.tsx:513-528`; no chart band |
| Evening close versus forecast | no | no | no | Forecast error exists only for resolved forecasts `market-depth.tsx:535-545` |
| Daily bunch capacity visible | no | no | no | Enforced `direct-channels.ts:115-127`; exposed only through `get_market_channels` `quotes.ts:280`; wizard lists channels as buttons `grain-sale-wizard.tsx:132-150` |
| Demand cap and settled bunches | partial | partial | no | Cap and headroom `flower-enterprise.ts:34-35,414-427`; shown in the Money desk `finance-desk.tsx:754-760` |
| Vase life on the lot | partial | partial | no | Expiry warning days `flower-enterprise.ts:951`; night notices `flower-enterprise.ts:988-994`; flower guidance `lot-quality.ts:798-825` |
| Held stock value today vs after holiday | no | no | no | Holding days and window only `protocol.ts:843-865`; no projected value comparison |
| Sales planner | no | no | no | No component for expected bunches, capacity or gaps |
| Player-entered price has no effect | yes | yes | yes | Spot quote description: caller prices are never accepted `quotes.ts:114` |
| Spoiled stock written down and itemized | partial | partial | no | Disposal cost per bunch `flower-enterprise.ts:44`; storage loss field `protocol.ts:851`; no holiday-specific write-down card |
| Worker cost for a holiday spike | partial | partial | no | Crew work orders and direct labour `direct-channels.ts:10`; no holiday overtime panel |
| Empty state | yes | yes | no | `No saleable lots in storage.` `market-depth.tsx:75-76`; `No flower lots yet` is absent, wizard says `No saleable lots` `grain-sale-wizard.tsx:95-98` |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- There is no chart. The season position card prints `latest X (+Y from Z) · range · N points` (`market-desk.tsx:309-321`); nothing draws a line, a today marker or a holiday badge, even though the closes are on the wire (`protocol.ts:1099-1103`).
- Holiday knowledge is locked in the engine. The flower peaks are constants inside `DEFAULT_PRICE_PROFILES` (`markets.ts:441-455`); the UI has no calendar, no lead time and no `Mother's Day is 9 days out` suggestion.
- The forecast band is not a price band. The only band is the advisor `errorBand` on a marketing signal (`protocol.ts:745-758`), not a shaded path around the flower close, and it is not crop-specific in the UI.
- Capacity has no surface. `directCapacityRemaining` (`direct-channels.ts:115-127`) is only reachable through a tool result, and the sale wizard's channel list (`grain-sale-wizard.tsx:132-150`) shows no sold-today or limit number.
- Vase life is a notice, not a state. The expiry warning (`flower-enterprise.ts:951,988-994`) reaches the inbox, but the lot row shows no `2 vase days left` chip and `remainingVaseLifeDays` is not projected (`protocol.ts:647-677`).
- The held-stock panel does not exist; a player cannot see `worth $140 today, $60 after the holiday`.
- The sales planner does not exist; there is no expected-bunches-by-day view, no gap warning and no re-timing of a cut.
- The flower enterprise summary is one dense grid (`finance-desk.tsx:727-771`), far from the market where the decision is made, and it shows settled bunches against cap but not the holiday.
- There is no peak-sale celebration: `juiceClass` only knows `fb-rise` and `fb-pulse-dot` (`juice.ts:14-21`), so even a genuine peak sale is a plain number change.

## Proposed UX

- **Flower Market card** on the farmstead map: a 40px sparkline of the last closes for the selected flower crop, holiday badges (`Mother's Day - 9d`) above the line, today's close and a one-word trend. One click opens the chart; no expanded table on the card.
- **Price chart screen** with a text summary first (`Prices rose from $7.80 to $10.42 over 6 days around Mother's Day`), then the chart: actual closes as a solid line, the forecast as a shaded band with a pattern fill, a vertical today line, holiday markers with lead time, and a table view toggle. Focus or hover shows exact values with units.
- **Holiday calendar** strip: one year row with each holiday badge, expected demand strength and recommended cut lead time; the current window glows, others are quiet.
- **Capacity strip** in the sale dialog: `Sold today 210 / 240 bunches - Maple Florist` per buyer, with a bar and the remaining number; when full, the next button becomes `Queue for tomorrow - loses 1 vase day` with `Hold in cooler` beside it.
- **Held stock panel** under the chart: each lot with vase days, condition, and two values side by side - `today $140.00` and `after holiday $60.00` - so the loss is visible before it happens.
- **Sales planner**: expected bunches by day, capacity remaining and a gap warning (`You will have 80 bunches with no buyer on day 132`), with `Re-time this cut` opening the cut work order.
- **Peak-sale receipt**: realized price versus the forecast band at the time of the cut, plus capacity used.
- **Primary flow**: Market card > chart > holiday window > plan cut > cut and bunch > sell into capacity > leftover decision (cool, clear, spoil).
- **Empty state**: `No flower lots yet. Plant cut flowers to catch the next holiday window.` and `No closes yet - the first market day will draw the chart.`

## Data and server needs

- Project the holiday calendar (day, name, crop, strength, lead days) from the seasonal profile (`markets.ts:441-455`) as a typed view rather than UI constants.
- Project per-channel daily capacity and sold-today (`direct-channels.ts:115-127`) into the market desk view; the `get_market_channels` tool already reads it (`quotes.ts:280`).
- Project a crop-level forecast path with a low/high band derived from the engine's forecast source, and keep the actual closes beside it (`protocol.ts:1099-1103`).
- Add remaining vase days and projected value to `SaleableLotView` (`protocol.ts:647-677`) from the persisted flower quality (`flower-quality.ts:240-260`).
- Expose flower demand settlements with day, buyer, bunches and price so the planner and receipt can show realized versus forecast (`flower-enterprise.ts:88-105`).
- Keep the entered price out of the call contract and echo the engine quote; the existing `ignoredArgs` pattern (`quotes.ts:508-522`) is the honest model.

## Accessibility

- Keyboard path: Market card > chart > table view > planner > sale dialog > capacity > confirm; the chart is reachable but never focus-trapped.
- The chart always has a text summary and a table alternative; the band is pattern plus label, not color alone.
- Vase-life countdowns are spoken in words (`two days left`) and also printed.
- Capacity is a `role="meter"` with used, limit and unit; the bar is never the only encoding.
- Reduced motion disables the line draw and any confetti; the receipt appears at its final values.
- Numbers use tabular figures and the same money format everywhere.

## Player mental model and learnability

- **Prerequisites:** the student knows flowers have a vase life and that a market price changes by day.
- **Likely misconception:** the forecast is the price. It is a band around an uncertain close, so the chart must separate the band from actual closes and the receipt must compare realized with forecast.
- **First success:** plan a cut for one holiday, sell bunches into the peak within daily capacity, and see the realized price versus the band.
- **Teaching order:** read the holiday calendar, plan a cut, watch the price path, sell into capacity, then handle leftovers.
- **Safe practice:** the first holiday has one buyer, a generous capacity and a tutorial sale.

## Usability risks

- **Cutting too late or too early for the peak** - prevention: the calendar shows lead time and the planner warns `your flowers need 5 more days`; recovery: the planner re-times the cut work order.
- **Hitting the daily capacity ceiling silently** - prevention: the capacity strip shows sold versus limit per buyer; recovery: `Hold in cooler` or another buyer keeps the bunches from wilting.
- **Holding wilting holiday stock too long** - prevention: the held-stock panel compares value today versus after the holiday; recovery: `Clear` discounts or disposes with the loss itemized.
- **Trusting a forecast as a promise** - prevention: the band is labeled with pattern and uncertainty text; recovery: `View forecast accuracy` after a miss.

## Emotional experience and pacing

- **Before:** anticipation - the holiday is coming and the calendar is glowing.
- **During:** timing tension - cut, bunch, sell before capacity and wilting close in.
- **After:** a festive high on a peak sale; a fair, itemized loss on spoiled stock.
- **Peak and ending:** the peak sale at the holiday close is the peak; the leftover decision is the ending. Remove any feeling that a low close was cheating.

## Juice and feedback moments

- **Holiday marker** (level 1): the badge appears on the chart and calendar with its lead time; reduced motion: same; sound: none.
- **Peak sale** (level 3, earned only when the close is a genuine seasonal peak): the price line meets the close and the receipt counts up; reduced motion: final receipt without confetti; sound: festive bell, opt-in.
- **Capacity full** (level 1): the strip fills and the next bunches queue with a vase-day warning; reduced motion: static strip; sound: none.
- **Spoiled write-down** (level 2): the loss line posts in amber with the amount and days held; reduced motion: static line; sound: none.

## Open questions

- How many holidays per year make timing a skill without making the calendar noisy?
- Should the forecast band visibly widen as the holiday approaches?
- Is confetti at a peak sale worth it, or does it read as marketing?
- Do students plan cuts from the calendar or only react to the price line?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can see a holiday window, plan a cut and sell into it without reading JSON or a tool name.
- [ ] The price chart marks holidays and shows the forecast band separately from actual closes.
- [ ] Daily capacity is visible and enforced, with a clear message when it is reached.
- [ ] Unsold perishable stock shows a warning and is written down rather than kept at full value.
- [ ] A player-entered price has no effect, and the UI says so.
- [ ] The realized sale appears in the journal/inbox with price versus forecast.
- [ ] A failed sale or spoiled lot is explained and visible.
- [ ] Workers needed for a holiday spike are shown with their cost.

## Core dependencies (out of scope)

- The seeded price path, mean reversion, holiday seasonal factors and the flower price profile are engine/catalog calibration; the UI displays them.
- Daily capacity values and storage decay rates are engine truth.
- The shelf-life spoilage share and write-down rules are engine rules.
- Market report notice cadence is a market-system setting.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - There is no chart. The season position card prints `latest X (+Y from Z) · range · N points` (`market-desk.tsx:309-321`); nothing draws a line, a today marker or a holiday badge, even though the closes are on the wire (`protocol.ts:1099-1103`).
  - Holiday knowledge is locked in the engine. The flower peaks are constants inside `DEFAULT_PRICE_PROFILES` (`markets.ts:441-455`); the UI has no calendar, no lead time and no `Mother's Day is 9 days out` suggestion.
  - The forecast band is not a price band. The only band is the advisor `errorBand` on a marketing signal (`protocol.ts:745-758`), not a shaded path around the flower close, and it is not crop-specific in the UI.
  - Capacity has no surface. `directCapacityRemaining` (`direct-channels.ts:115-127`) is only reachable through a tool result, and the sale wizard's channel list (`grain-sale-wizard.tsx:132-150`) shows no sold-today or limit number.
  - Vase life is a notice, not a state. The expiry warning (`flower-enterprise.ts:951,988-994`) reaches the inbox, but the lot row shows no `2 vase days left` chip and `remainingVaseLifeDays` is not projected (`protocol.ts:647-677`).
  - The held-stock panel does not exist; a player cannot see `worth $140 today, $60 after the holiday`.
  - The sales planner does not exist; there is no expected-bunches-by-day view, no gap warning and no re-timing of a cut.
  - The flower enterprise summary is one dense grid (`finance-desk.tsx:727-771`), far from the market where the decision is made, and it shows settled bunches against cap but not the holiday.
  - There is no peak-sale celebration: `juiceClass` only knows `fb-rise` and `fb-pulse-dot` (`juice.ts:14-21`), so even a genuine peak sale is a plain number change.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
