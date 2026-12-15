# Holiday flower demand - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/64-flower-holiday-demand-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Market desk already draws a commodity price board with the day's close, change against base, a close sparkline, a table of past closes and a same-calendar-day seasonal average and p10-p90 band from earlier years, which is the honest skeleton of a holiday timing screen; but no holiday marker or calendar exists, the band is explicitly not a forecast, flower futures have no curve, daily capacity is not projected, a bunch lot's vase life is absent from the sale dialog, and unsold holiday stock has no write-down or held-value view.

## What the prompt asks for

- A readable price chart with holiday markers, a forecast band and the actual evening close.
- Timing that matters: cut and bunch decisions that lead or lag the peak, and a visible window.
- Capacity as a real ceiling: a daily bunch meter that caps how much of a spike can be captured.
- Perishability as fair consequence: unsold holiday stock visibly wilts and is written down, not silently kept at full value.
- An honest market: a player-entered price is ignored and the engine quote settles.
- Guided Farm: a Flower Market card with a mini sparkline and holiday badges, a Season Planner, and suggestion cards ("Mother's Day is 9 days out - start cutting").
- Manual: Markets > Price chart and direct sale, plus Holdings for held lots.
- AI cockpit: a market-timing job view with the price path the model read, its cut and sale calls, and the realized outcome.
- A holiday calendar with demand strength and recommended cutting lead time.
- A price chart with evening closes, a shaded forecast band, a today line and holiday markers, with exact values on hover or focus.
- A capacity strip per buyer, a held-stock panel comparing value today versus after the holiday, and a sales planner with a gap warning.
- A sale dialog whose quantity is capped by `min(lot, capacity left)`, with a per-bunch quote and a receipt that compares realized price with the band.
- Warnings for a cut that lands after the peak, near-full capacity and a lot with two vase days left.
- Recovery for a missed forecast, full capacity and spoiled stock, each with an action.
- Accessibility: keyboard path, a chart text summary and table view, pattern-plus-label bands, spoken vase-life countdowns, reduced motion, a 360 px table fallback, and an axe-clean card and dialog.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Price path with closes, day and change | yes | yes | no | Commodity price board per product with price, change vs base and as-of day (`market-desk.tsx:331-471`), plus a table of past closes (`market-teach.ts:125-157`). |
| Sparkline of recent closes | yes | yes | no | SVG polyline with a text `aria-label` (`market-desk.tsx:294-329`), bounded to the last 40 closes (`market-teach.ts:74-75, 139`). |
| Seasonal band and average | yes | yes | no | Same-day p10/median/p90 and year-count average from earlier closes, explicitly "never a forecast" (`market-teach.ts:188-247`); rendered at `market-desk.tsx:406-462`. |
| Holiday markers and calendar | no | no | no | No holiday surface exists. The gift-holiday pulses live only in the fallback price profile (`markets.ts:440-460`) and the Gaussian seasonal factor (`markets.ts:548-575`); no projection names them. |
| Forecast band distinct from closes | no | no | no | The only band is the historical seasonal spread, not a forward forecast; flower futures are refused by the bushel-only gate (`markets.ts:709-722`), so `Store or sell?` has no flower curve (`market-desk.tsx:479-520`). |
| Capacity strip per buyer | no | no | no | The flower view carries only the annual demand cap and headroom (`florist-bench.tsx:183-186`; `protocol.ts:3132-3134`); direct-channel daily capacity is settled engine-side (`direct-channels.ts:100-107`) and never projected. |
| Vase life in the sale dialog | no | no | no | `SaleableLotView` has no vase-life field (`protocol.ts:1093-1125`), and the sale quality detail says flower detail is not published on that view (`lot-quality.ts:255-261`); vase life appears only on the storage passport (`:509-521`) and the bench (`florist-bench.tsx:235-252`). |
| Held-stock value today vs after holiday | partial | partial | no | Storage lots show quantity, value, holding temperature and vase life (`lot-quality.ts:375-527`); no projected after-holiday value or write-down preview exists. |
| Sales planner and gap warning | no | no | no | No planner exists; the only cut timing hint is the field stand card's cuts this year and GDD to the next cut (`field-stand-card.tsx:573-585`). |
| Unbounded spiked quantity | partial | partial | no | Quantity is capped by the lot in the sale wizard (`grain-sale-wizard.tsx:170-186`) but not by capacity; the florist headroom cap is enforced at settlement (`flower-enterprise.ts:487-505`). |
| Warnings (late cut, capacity full, two vase days) | partial | partial | no | Bench wilting sentence at two days (`florist-bench.tsx:310-314`) and storage flags at five days (`lot-quality.ts:515-521`); no peak-timing or capacity warning. |
| Write-down of spoiled holiday stock | partial | partial | no | Spoiled finished goods show salvage (`processing-desk.tsx:240-250`), settlement culls leftovers into cull grades (`flower-enterprise.ts:600-620`), and the enterprise budget carries cull loss (`florist-bench.tsx:177-181`); no holiday-stock write-down line. |
| Player price ignored and said so | yes | yes | no | "The engine prices the lot from its quality and standing. A price field you type is ignored." (`grain-sale-wizard.tsx:249-255`). |
| Receipt compares realized with forecast | partial | partial | no | The receipt stage prints net and up to four `*Cents` keys (`action-dialog.tsx:920-940`); the persisted receipt stores only the net (`protocol.ts:1383-1400`), with no band comparison. |
| AI cockpit timing job view | no | no | partial | The decision trace groups market calls by round (`decision-trace-panel.tsx:120-278`); no price path, cut/sale call or realized-versus-peak label. |

Legend: yes = the surface exists and is named for this feature; partial = reachable only through a generic tool form, a flat fact or a raw slice; no = nothing in the dashboard.

## Gaps

- Holidays are unnamed: the cut-flower profile encodes a pre-harvest peak at day 45 and a harvest peak at day 250 (`markets.ts:440-460`) and the factor is a Gaussian with 45- and 36-day widths (`markets.ts:548-575`), but the UI never says "Valentine's", never lists lead times, and has no calendar strip.
- The band is backward-looking: `seasonalBand` is built from earlier years' same-day closes and is documented as descriptive statistics, never a forecast (`market-teach.ts:220-246`); the prompt's shaded forecast band therefore has no honest source yet.
- There is no capacity meter: the annual florist cap (`florist-bench.tsx:183-186`) is a different quantity from a daily bunch limit, and the direct channel's daily capacity (`direct-channels.ts:100-107`) is not in `TurnContext`.
- The sale dialog cannot show vase life: the saleable-lot row omits it (`protocol.ts:1093-1125`), so the "2 vase days left" warning cannot appear where the sale is decided even though the storage passport knows it (`lot-quality.ts:509-521`).
- Held-stock value is a single current number: there is no `value today` versus `value after the holiday` pair and no write-down preview for wilting stock.
- No cut planner exists: the only timing facts are the stand's cuts this year and GDD to the next cut (`field-stand-card.tsx:573-585`), with no target-day picker or "your flowers need 5 more days" warning.
- The receipt does not compare realized with forecast; the persisted settlement keeps the posted net only (`protocol.ts:1383-1400`), and the estimate behind it is not stored.
- No flower suggestion card: `suggestions.ts:100-462` has no branch for wilting bunches, holiday timing or a flower market event.
- The AI cockpit cannot judge timing because it keeps calls, not outcomes: no early/on-time/late label against the realized peak.

## Proposed UX

- **Flower Market card** on the Farmstead board: a small sparkline of the two flower products, the next holiday badge with days out, today's close, and a `Plan a cut` button. One card, no new desk.
- **Holiday strip** inside the Market desk above the price board: a year ribbon with named holidays (Valentine's, Mother's Day, summer wedding window, harvest), each with an expected strength word (`strong`, `medium`) and a recommended cutting lead time. A hover or focus shows the exact day and the basis (`seasonal profile`, `provisional`).
- **Price chart** per flower product: evening closes as the line, the historical p10-p90 band shaded with a pattern and a label `seasonal range (p10-p90, 6 yrs) - not a forecast`, holiday markers as vertical ticks, and a `today` line. Window chips `7 / 30 / 90 days` redraw it; the table view is always one toggle away.
- **Capacity strip** under the chart: `Today: 210 of 240 bunches sold` per buyer, with the limit source named (`daily channel capacity`), and a `Hold in cooler` button when it fills.
- **Held stock panel** in the bench: each lot with `vase 3 d`, `value now $182`, `value after the holiday $120 (estimate)`, and the projected write-down tagged as an estimate beside the today value, never instead of it.
- **Season planner** in the Flower Workshop: field, target holiday, recommended cut day, `cut lands 5 days before the peak` or `your flowers need 5 more days`, and a `Queue a cut` button that creates the real work order.
- **Sale dialog** keeps the capacity cap and the vase days visible: `240 max today - 30 will queue`, `this lot: 2 vase days left`, with the quote per bunch and the engine-price note.
- **Receipt** stays in the dialog: settled quote, `210 of 240 capacity used`, `realized $104.20 vs seasonal band $88-$121`, vase days left on the remainder, and `Sell another` / `Done`.
- **Recovery cards**: `Forecast was high, the close came in low` -> `View forecast accuracy`; `Capacity full - bunches wait until tomorrow and lose a vase day` -> `Hold in cooler`; `Unsold stock spoiled, written down $180` -> the itemized journal line.

## Data and server needs

- Publish the flower price profiles as named seasonal windows (holiday name, day, strength, lead time) from the market profiles (`markets.ts:440-460`) instead of leaving them as anonymous peak days.
- Project daily direct-channel capacity, sold today and remaining per buyer (from `direct-channels.ts:100-107` and the channel catalog) into the flower or sales view.
- Add `vaseLifeDaysRemaining` and `initialVaseLifeDays` to `SaleableLotView` (`protocol.ts:1093-1125`).
- Persist the estimate behind a settlement so a receipt can print realized versus forecast; `SettlementReceiptBoardView.unpublished` already names this gap (`protocol.ts:1392-1400`).
- Project per-lot projected value at a future day (a bounded estimate using the shelf-life and price path) so the held-stock panel can show today versus after the holiday without inventing a number.
- Keep the seeded price path, holiday factors, capacity and decay in the engine; the UI only displays them.

## Accessibility

- Keyboard path: Flower Market card -> holiday strip -> price chart -> table view -> capacity strip -> sale dialog.
- The chart has a text summary ("price rose from $7.80 to $10.40 over six days around the holiday") and a table view; the band uses a pattern plus a label, not colour alone.
- Vase-life countdowns are announced in words (`two days left`) and duplicated in an `aria-live="polite"` region at the two-day threshold.
- Money, bunches and days use tabular figures with units; estimates are marked in words.
- Reduced motion disables the chart draw and any peak-sale confetti; at 360 px the chart falls back to the table and the planner stacks field, target day and capacity in one column.

## Player mental model and learnability

- **Prerequisites:** the student knows flowers have a vase life and that a market price changes by day.
- **Likely misconception:** the band is the price. It is a spread of past closes, so the chart separates the band from actual closes and the receipt compares realized with the band.
- **First success:** plan a cut for one holiday, sell bunches into the peak within capacity, and see the realized price next to the band.
- **Teaching order:** read the holiday strip, plan a cut, watch the price path, sell into capacity, then handle leftovers.
- **Safe practice:** the first holiday has one buyer, a generous capacity and a tutorial sale.

## Usability risks

- **Cutting too late or too early for the peak** - prevention: the holiday strip names the lead time and the planner warns `your flowers need 5 more days`; recovery: the planner re-times the cut order.
- **Hitting the daily capacity ceiling** - prevention: the capacity strip shows sold versus limit per buyer; recovery: `Hold in cooler` or another buyer keeps the bunches from wilting.
- **Holding wilting holiday stock too long** - prevention: the held panel compares value today with after-holiday value; recovery: `Clear` discounts or disposes with the loss itemized.
- **Trusting the band as a promise** - prevention: the band is labelled `seasonal range - not a forecast`; recovery: `View forecast accuracy` after a miss.
- **Trust risk: the after-holiday projection read as money in hand** - prevention: it is tagged `(estimate)` and sits beside the today value; recovery: the eventual write-down line reconciles it.
- **A full capacity silently trimming the sale** - prevention: the quantity field caps at capacity left and says `240 max today - 30 will queue`; recovery: `Hold in cooler`.

## Emotional experience and pacing

- **Before:** anticipation - the holiday is coming and the calendar is glowing.
- **During:** timing tension as cut, bunch, capacity and wilting close in.
- **After:** a festive high on a peak sale; a fair, itemized loss on spoiled stock.
- **Peak and ending:** the peak sale at the holiday close is the peak; the leftover decision is the ending. Remove any feeling that a low close was cheating by showing the band's uncertainty before the sale.

## Juice and feedback moments

- **Holiday marker** (level 1): the badge appears on the strip with its lead time; reduced motion: same; sound: none.
- **Peak sale** (level 3): the price line reaches the close and the receipt counts up, with confetti only at a genuine peak; reduced motion: final receipt without confetti; sound: festive bell, opt-in.
- **Capacity full** (level 1): the capacity strip fills and the next bunches queue with a vase-day warning; reduced motion: static strip; sound: none.
- **Spoiled write-down** (level 2): the loss line posts in amber with the amount and days held; reduced motion: static line; sound: none.

## Open questions

- How many holidays per year make timing a skill without making the calendar noisy?
- Should the band visibly widen as the holiday approaches, or stay a fixed historical spread?
- Is confetti at a peak sale worth it, or does it read as marketing?

## Acceptance criteria

- [ ] A student can see a holiday window, plan a cut and sell into it without reading JSON or a tool name.
- [ ] The price chart marks holidays and shows the band separately from actual closes, labelled as not a forecast.
- [ ] Daily capacity is visible and enforced, with a clear message when it is reached.
- [ ] Unsold perishable stock shows a warning and is written down rather than kept at full value.
- [ ] A player-entered price has no effect, and the UI says so.
- [ ] The realized sale appears in the journal/inbox with price versus band.
- [ ] A failed sale or spoiled lot is explained and visible.
- [ ] Workers needed for a holiday spike are shown with their cost.
- [ ] No raw tool name, JSON or market id appears on the chart or sale dialog; the unit is always "bunches".
- [ ] Every number is bounded and unit-labelled: quantity is capped by the lot and daily capacity, the quote carries $/bunch, and the band is tagged "(estimate)".
- [ ] Current state sits beside the choice: capacity sold versus limit and the lot's vase days are visible in the sale dialog.
- [ ] The sale ends in an in-dialog receipt that sets the realized price next to the seasonal band.
- [ ] A 360 px render of the market card and sale dialog has no horizontal overflow and passes axe with no serious/critical findings.

## Core dependencies (out of scope)

- The seeded price path, mean reversion, holiday seasonal factors and the flower price profile are engine/catalog calibration; the UI displays them.
- Daily capacity values and storage decay rates are engine truth.
- The shelf-life spoilage share and write-down rules are engine rules.
- Market report notice cadence is a market-system setting.
