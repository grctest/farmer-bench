# Holiday flower demand - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/64-flower-holiday-demand-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The dashboard already knows most of the vocabulary the prompt needs: the Market desk draws a per-product close sparkline and compares today's price with a seasonal baseline and band computed from earlier realized closes (`src/_astro/src/components/game/market-desk.tsx:306-341`, `src/_astro/src/components/game/market-desk.tsx:368-429`; `src/_astro/src/game/market-teach.ts:219-228`), the marketing signals panel prints forecast ranges, accuracy, bias and expiry with explicit estimate marking (`src/_astro/src/components/game/market-depth.tsx:1027-1089`), the florist bench tracks a demand cap with settled bunches and headroom (`src/_elysia/app/src/protocol.ts:3607-3609`; `src/_astro/src/components/game/florist-bench.tsx:191-194`), and a flower sale gate warns on short vase life and cull grade (`src/_astro/src/game/flower-plan.ts:49-90`). What is missing is the holiday layer itself: there is no holiday calendar, marker or cutting lead-time anywhere in the frontend, no daily per-buyer bunch capacity (only a seasonal demand cap), no Season Planner that times a cut to a peak, and no itemized wilting write-down line. A player-entered price is correctly declared ignored (`src/_astro/src/components/game/grain-sale-wizard.tsx:249-252`).

## What the prompt asks for

- Price discovery as a skill: a readable price chart with holiday markers, a forecast band and the actual evening close.
- Timing that matters: cut and bunch decisions lead or lag the peak, with a visible window.
- Daily bunch capacity as a real ceiling on how much of a spike can be captured.
- Perishability as a fair consequence: unsold holiday stock visibly wilts and is written down, not silently kept at full value.
- An honest market: a player-entered price is ignored and the engine quote settles.
- Guided Farm: a Flower Market card with a mini price sparkline and holiday badges, a Season Planner and suggestion cards.
- Manual: More Tools → Markets → price chart and direct sale, plus Holdings for held lots.
- AI cockpit: a market-timing job view with the price path, cut/sale calls and the realized outcome.
- A held-stock panel comparing value today versus after the holiday, and a capacity strip per buyer.
- An in-dialog receipt with settled quote, capacity used, realized versus forecast and vase days left on the remainder.
- Accessibility: keyboard path, a text summary and table view of the chart, pattern-plus-label forecast bands, reduced motion and an axe-clean 360 px dialog.

## Current UX support

Legend: **yes** = the surface exists and is named for this feature; **partial** = reachable only through a generic tool form, a flat fact or a raw slice; **no** = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Price history / sparkline | partial | partial | no | `CloseSparkline` draws published closes (`src/_astro/src/components/game/market-desk.tsx:306-341`); seasonal row shows baseline, range and samples (`src/_astro/src/components/game/market-desk.tsx:368-429`). |
| Forecast band separate from closes | partial | partial | no | Advice signal prints `± error band`, accuracy, bias and expiry (`src/_astro/src/components/game/market-depth.tsx:1027-1069`); forecasts print p10–p90 (`src/_astro/src/components/game/market-depth.tsx:1070-1088`); seasonal band is descriptive, not a forecast (`src/_astro/src/game/market-teach.ts:219-228`). |
| Holiday markers / calendar | no | no | no | No `holiday` identifier exists anywhere in `src/_astro/src`; work windows are generic open/close spans (`src/_astro/src/game/work-window.ts:31-56`). |
| Cut timing to a peak | no | no | no | Generic work-order planner and carry-over exist (`src/_astro/src/components/game/work-orders-desk.tsx:222-232`); no flower-cut target-day control. |
| Daily bunch capacity | partial | partial | no | Seasonal `demandCapBunches`, `settledBunches`, `headroomBunches` are published (`src/_elysia/app/src/protocol.ts:3607-3609`; `src/_astro/src/components/game/florist-bench.tsx:191-194`), not a per-day per-buyer meter. |
| Player price ignored | yes | yes | no | Sale wizard states the engine prices from quality and standing and a typed price is ignored (`src/_astro/src/components/game/grain-sale-wizard.tsx:249-252`). |
| Vase-life warning | partial | partial | no | Bench wilting count and per-grade shelf days (`src/_astro/src/components/game/florist-bench.tsx:84-89`, `src/_astro/src/components/game/florist-bench.tsx:121-130`); passport flags `≤5 d` (`src/_astro/src/game/lot-quality.ts:510-525`). |
| Vase-life sale gate | partial | partial | no | `flowerSaleGate` warns at ≤2 days and blocks past vase life (`src/_astro/src/game/flower-plan.ts:49-76`), rendered through `SaleGateBanner` (`src/_astro/src/components/game/sale-gate-banner.tsx:40-141`). |
| Spoilage / write-down line | partial | partial | no | Cull rows and disposal records are projected (`src/_astro/src/components/game/florist-bench.tsx:131-136`); no itemized holiday write-down with a dollar amount. |
| Sale receipt with capacity + forecast comparison | no | no | no | The wizard shows an itemized estimate ticket and sale gate (`src/_astro/src/components/game/grain-sale-wizard.tsx:128-171`), but no capacity-used or realized-versus-band line. |
| Crew cost for a holiday spike | partial | partial | no | Crew slots and paused work are on the Work Orders desk (`src/_astro/src/components/game/work-orders-desk.tsx:153-214`), not tied to a cut peak. |
| AI cockpit timing view | no | no | partial | Decision trace reports calls and rejections (`src/_astro/src/components/game/decision-trace-panel.tsx:30-48`, `src/_astro/src/components/game/decision-trace-panel.tsx:122-159`); no early/on-time/late classification. |
| Empty state | partial | partial | no | Bench hides itself with no flower lots (`src/_astro/src/components/game/florist-bench.tsx:66-74`); no planting prompt is rendered. |
| Chart accessibility | partial | partial | no | Sparkline is an `<svg role="img">` with a point-count label (`src/_astro/src/components/game/market-desk.tsx:325-340`); no text summary sentence or table toggle for the line. |

## Gaps

- **No holiday concept exists.** A full-tree search of `src/_astro/src` returns no holiday identifier, so the calendar strip, demand-strength badges and recommended cutting lead time cannot be shown without a server projection.
- **The chart is a close sparkline, not a decision chart.** `CloseSparkline` plots only `priceCents` points with a point-count `aria-label` (`src/_astro/src/components/game/market-desk.tsx:306-341`); it has no `today` line, no shaded forecast region and no hover/focus value readout.
- **Two different "bands".** The Marketing signals panel publishes an advice `errorBand` and forecast p10–p90 (`src/_astro/src/components/game/market-depth.tsx:1039-1088`), while `seasonalBand` is a descriptive statistic over past closes (`src/_astro/src/game/market-teach.ts:219-228`). Neither is a holiday-window projection, and nothing explains the difference to a player.
- **Capacity is seasonal, not daily.** `demandCapBunches`/`headroomBunches` (`src/_elysia/app/src/protocol.ts:3607-3609`) tell a player how much of the year's demand is unfilled, not how many bunches a buyer will take today; there is no "240 max today, 30 will queue" message.
- **No cut planner.** Work orders and carry-over are generic (`src/_astro/src/components/game/work-orders-desk.tsx:222-232`, `src/_astro/src/components/game/work-orders-desk.tsx:382-454`), so the "flowers need 5 more days" warning has no surface to live on.
- **No write-down receipt.** Cull/disposal rows exist (`src/_astro/src/components/game/florist-bench.tsx:131-136`), but past-vase-life stock is gated (`src/_astro/src/game/flower-plan.ts:56-63`) without a "written down by $180.00" itemized journal line.
- **No realized-versus-forecast comparison.** The receipt never compares the settled close with the band the player saw; settlement lines mark estimates (`src/_astro/src/game/settlement-preview.ts:31-49`), but the band is not carried forward.
- **Chart semantics are thin.** The only accessible description is an `N-point close history` label (`src/_astro/src/components/game/market-desk.tsx:325-340`), not the requested "price rose from 78 to 104 over 6 days".

## Proposed UX

- **Flower Market card** on the Farmstead board: current price with unit, a 30-point close sparkline reusing `CloseSparkline` (`src/_astro/src/components/game/market-desk.tsx:306-341`), a `peak in 9 days` chip once the server publishes it, and one `Plan a cut` button.
- **Price chart panel**: published closes as points, a shaded forecast band with a hatch pattern plus a `(estimate)` text label, a vertical `today` line, and focus/hover readouts showing exact values. Below it, a text summary — "Price rose from 78 to 104 over 6 days around the holiday" — and a `<table>` toggle; this satisfies the chart-accessibility requirement without changing the engine data.
- **Holiday calendar strip**: a year strip of badges with demand strength and recommended cutting lead time, projected by the server; out-of-range holidays stay greyed with their next window, following the "blocked is still discoverable" rule (`src/_astro/src/game/work-window.ts:31-56`).
- **Season Planner**: one field, a target-day picker constrained to the holiday window, defaulting to the recommended cut day, and a single line `cut lands 2 days before the peak — on time`. Reuse the work-order stack and plan queue (`src/_astro/src/components/game/work-orders-desk.tsx:222-232`) rather than adding a new desk.
- **Capacity strip**: `sold today 210 / 240 bunches · 30 queue` per buyer, using the published headroom (`src/_astro/src/components/game/florist-bench.tsx:191-194`) split to a daily figure by the server; the sale quantity input caps at capacity left and says what queues (`src/_astro/src/components/game/grain-sale-wizard.tsx:217-239`).
- **Held-stock panel**: each lot with vase days, condition, `value today` and `value after holiday (estimate)` side by side, reusing the storage passport rows (`src/_astro/src/game/lot-quality.ts:369-552`) and the flower sale gate (`src/_astro/src/game/flower-plan.ts:28-90`).
- **Sale receipts** add `capacity 210 of 240`, `close $104.20 · band $98–106 (estimate)` and `vase days left on remainder: 3`, using the shared receipt stage (`src/_astro/src/components/game/action-dialog.tsx:492-506`).
- **Leftover routes**: `Hold in cooler`, `Clear at cull price`, `Dispose` built from the existing cull tray (`src/_astro/src/components/game/florist-bench.tsx:131-136`) with an itemized write-down line when a lot spoils.
- **AI cockpit strip**: `timing: on time · cut day 241 · sold 210 into close 104 · early/late flag`, linked to the existing trace rows (`src/_astro/src/components/game/decision-trace-panel.tsx:122-159`).

## Data and server needs

- Publish the holiday calendar: name, crop, window start/end, expected demand strength, recommended cutting lead time and the daily bunch capacity per buyer. None of this exists in `src/_elysia/app/src/protocol.ts` today.
- Publish a forecast series alongside realized closes, with a lower/upper band and a `resolved`/`error` outcome so the receipt can compare realized against the band the player saw (`src/_astro/src/components/game/market-depth.tsx:1070-1088` already renders this shape for advice forecasts).
- Project the remaining vase-life days onto `SaleableLotView` (`src/_elysia/app/src/protocol.ts:1163-1196`) from `StorageLotView` (`src/_elysia/app/src/protocol.ts:1580-1587`) so the sale dialog can show freshness on the sale day.
- Project a per-lot write-down amount and the days held when a lot is disposed or settles as cull; the cull tray already reads disposal records from the ledger (`src/_astro/src/components/game/florist-bench.tsx:131-135`).
- Keep the price path, seasonal factors and spoilage math in the engine; the UI only reads and labels them.
- Redaction/privacy: forecasts and demand strength are public market projections; a buyer's daily capacity is commercial data and should be shown as a published limit, never as another operator's private order book.

## Accessibility

- Keyboard path: Market card → chart → planner → sale dialog → receipt, with focus trapped and restored (`src/_astro/src/components/game/action-dialog.tsx:312-339`).
- The chart carries a text summary sentence and a data-table toggle; both the sparkline and the band have accessible names matching visible content, not a product id.
- Forecast bands use a hatch pattern and the word `(estimate)`, never colour alone; holiday badges use icon plus label.
- Vase-life countdowns are announced in words (`2 days left`), and the gate's `Clock` component already renders time with a unit (`src/_astro/src/components/game/sale-gate-banner.tsx:16-21`, `src/_astro/src/components/game/sale-gate-banner.tsx:78-95`).
- Reduced motion disables the chart draw and any peak confetti; the OS query is honoured in CSS (`src/_astro/src/styles/global.css:216`) and must be honoured in JS count-ups.
- At 360 px the chart falls back to its table view, the planner stacks field/target-day/capacity in one column, chart cursor, badges and the quantity stepper keep 44 px targets, and no element forces horizontal page scroll; axe must be clean of serious/critical findings.

## Player mental model and learnability

- **Prerequisites:** the student knows flowers have a vase life and that a market price changes by day.
- **Likely misconception:** the forecast is the price. The chart must separate the band from actual closes, and the receipt must place realized beside the band rather than replacing it.
- **First success:** plan a cut for one holiday, sell bunches into the peak within daily capacity, and see the realized price versus the band.
- **Teaching order:** read the holiday calendar → plan a cut → watch the price path → sell into capacity → handle leftovers.
- **Safe practice:** the first holiday has one buyer, generous capacity and a tutorial sale with a preview; cancelling a cut work order before activation costs nothing.

## Usability risks

- **Cutting too late or too early** — prevention: the calendar shows cutting lead time and the planner warns "your flowers need 5 more days"; recovery: re-time the work order from the queue.
- **Hitting the daily capacity ceiling** — prevention: the strip shows sold versus limit per buyer; recovery: `Hold in cooler` or a second buyer keeps the bunches from wilting.
- **Holding wilting stock too long** — prevention: the held-stock panel compares value today versus after the holiday; recovery: `Clear` or `Dispose` with the loss itemized.
- **Trust risk — treating the band as a promise** — prevention: pattern plus `(estimate)` plus an uncertainty sentence; recovery: `View forecast accuracy` using the published `error`/`resolved` fields (`src/_astro/src/components/game/market-depth.tsx:1080-1087`).
- **Trust risk — a daily limit silently dropping quantity** — prevention: the quantity input caps at capacity left and names queued bunches (`src/_astro/src/components/game/grain-sale-wizard.tsx:72-85`, `src/_astro/src/components/game/grain-sale-wizard.tsx:230-239`); recovery: cool the queue.
- **Disabled-option risk** — an out-of-window offering or a buyer at daily capacity keeps its row with `Next window day 250` / `At today's limit`, never a hidden control.

## Emotional experience and pacing

- **Before:** anticipation — the holiday is coming and the calendar chip is warm.
- **During:** timing tension — cut, bunch and sell before capacity and wilting close in; decision surfaces stay calm at level 1.
- **After:** a festive high on a peak sale, a fair itemized loss on spoiled stock.
- **Peak and ending:** the peak sale at the holiday close is the peak; the leftover decision is the ending. Remove any feeling that a low close was cheating — the band made the uncertainty visible.

## Juice and feedback moments

- **Holiday marker** (level 1): the badge appears on the chart and calendar with its lead time; reduced motion: same; sound: none.
- **Peak sale** (level 3): the price line reaches the close and the receipt counts up, with confetti only at a genuine, numerically shown peak; reduced motion: final receipt without confetti; sound: festive bell, opt-in.
- **Capacity full** (level 1): the strip fills and queued bunches carry a vase-day warning; reduced motion: static strip; sound: none.
- **Spoiled write-down** (level 2): the loss line posts in amber with the amount and days held; reduced motion: static line; sound: none.

## Open questions

- How many holidays per year make timing a skill without turning the calendar into noise — and does a dense calendar violate the eight-choices-at-a-time rule?
- Should the forecast band visibly widen as the holiday approaches, and would a widening band read as competence or as the game losing control?
- Is confetti at a peak sale worth it, or does it read as marketing inside a learning tool? A four-condition study would answer this (explanatory vs decorative at equal intensity).

## Acceptance criteria

- [ ] A student can see a holiday window, plan a cut and sell into it without reading JSON or a tool name.
- [ ] The chart marks holidays and shows the forecast band separately from actual closes.
- [ ] Daily capacity is visible and enforced, with a clear message when it is reached.
- [ ] Unsold perishable stock shows a warning and is written down rather than kept at full value.
- [ ] A player-entered price has no effect, and the UI says so (`src/_astro/src/components/game/grain-sale-wizard.tsx:249-252`).
- [ ] The realized sale appears in the journal/inbox with price versus forecast.
- [ ] A failed sale or spoiled lot is explained and visible.
- [ ] Workers needed for a holiday spike are shown with their cost.
- [ ] No raw tool name, JSON or market id appears on the chart or sale dialog; the unit is always "bunches".
- [ ] Every number is bounded and unit-labelled: quantity capped by lot and daily capacity, quote as $/bunch, band tagged `(estimate)`.
- [ ] Current state sits beside the choice: capacity sold/limit and the lot's vase days stay visible in the sale dialog.
- [ ] The sale ends in an in-dialog receipt that sets realized price next to the forecast band.
- [ ] A 360 px render of the card and sale dialog has no horizontal overflow and passes axe with no serious/critical findings.
- [ ] A test names the timing rule: a cut outside the window warns before confirmation, and a stale forecast is labelled at sale.

## Core dependencies (out of scope)

- The seeded price path, mean reversion, holiday seasonal factors and flower price profile are engine/catalog calibration; the UI displays them and never recomputes them.
- Daily capacity values, cooler decay rates and the shelf-life spoilage/write-down rules are engine truth.
- Market report notice cadence and work-order timing are engine/scheduler settings; the UI surfaces state and reasons only.
- A fixed-seed holiday ROI is unproven; the UI must not promise that timing a peak pays for itself.
