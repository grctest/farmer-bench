# Report day announcement - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/02-report-day-announcement-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine schedules four seeded report days with bands, an enable switch and due alerts, and the Manual `manage_markets` tool can enable and list them, but the dashboard has no calendar, countdown, briefing, scenario strip or result card, and the report step is invisible in the day-over-day price chips.

## What the prompt asks for

- Four fixed report days as a visible, learnable rhythm instead of hidden randomness.
- Teaching that a report moves prices by a bounded amount in either direction and that being positioned is a choice.
- A pre-report decision (hold, hedge, sell part, do nothing) with a clear risk read.
- The announcement result and its effect on offers within one evening, with direction and size attributed.
- A reliable calendar: reports fire once per year on their day, and the player can see whether the rhythm is on.
- Honesty that a report is information, not guaranteed profit.
- A Market calendar card, a countdown chip in the Deadline tab, a day-before suggestion and a post-report result card.
- `manage_markets` with an enable action and a report readout.
- A briefing (what it measures, band, exposure, risk line), a scenario strip and a result card with old and new close.
- A report history table and an honest "reports off" state with one enabling action.
- Night-before Inbox reminder with enabling actions, and no silent overnight change.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game`), Manual (`/play`), AI cockpit (`/ai`).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Calendar with four days, crops and bands | no | partial | partial | `MARKET_REPORTS` exists (`farmbench/engine/market-rhythm.ts:21`); `manage_markets` action `calendar` returns it (`tools/registry/market-rhythm.ts:70`); only as form output in the Inbox. |
| Enable reports and display on/off | partial | partial | partial | `enableMarketRhythm` (`market-rhythm.ts:183`); Guided chore `market-reports` (`game/action-catalog.ts:542`); `marketReport.enabled` is projected (`observe.ts:2514`) but no desk renders it. |
| Countdown chip in the Deadline tab | no | no | no | `DeadlinesTab` renders engine deadlines only (`journal-panel.tsx:364`); report alerts go to Alerts, not Deadlines (`market-rhythm.ts:312`). |
| Pre-report briefing with exposure | no | no | no | No component joins lots, positions and cash with the band. |
| Scenario strip (favourable/flat/unfavourable) | no | no | no | No projection exists on client or server. |
| Post-report result card with attribution | no | no | no | Only an Inbox notice string with bps and a raw tick (`market-rhythm.ts:262`). |
| History of applied report steps | no | no | no | `appliedReportBps` is persisted (`market-rhythm.ts:55`) but never projected. |
| Honest "reports off" state | no | partial | partial | `marketRhythmStatus` reads the persisted seam (`market-rhythm.ts:152`); `get_input_market` returns it (`tools/registry/markets.ts:2045`); no UI reads it. |
| Night-before reminder with actions | partial | partial | no | `marketRhythmAlerts` produce text-only alerts within 7 days (`market-rhythm.ts:312`); no enabling actions attached. |
| Seed-stable report steps | yes | yes | yes | `reportStepBps` draws from `uniform(seed, 'markets.report', ...)` (`market-rhythm.ts:71`). |

## Gaps

- The report day exists in the engine but not on the dashboard: `marketRhythmStatus` computes `nextReport.daysUntil` (`market-rhythm.ts:158`), yet `TurnContext` exposes only `marketReport.enabled` and `appliedReports`, and `MarketDesk` never reads them (`market-desk.tsx`).
- `InfoDesk` tries to build a report-day strip from `marketReport` numeric day keys (`info-desk.tsx:169`), but the projection has no day keys, so the calendar is empty unless some record happens to carry a report day.
- The step is invisible in the price chip: `advanceMarketRhythmNight` moves both `pricesCents` and `basePricesCents` (`market-rhythm.ts:221`), and the chip is `price - base` (`observation.ts:1069`), so the report cancels out of the day-over-day delta.
- There is no pre-report exposure join, no scenario math, no result card and no history table.
- `marketRhythmAlerts` are text-only and land in the Alerts tab (`journal-panel.tsx:346`); `buildSuggestions` has no report-aware suggestion, only a generic deadline nudge (`suggestions.ts:307`).
- `market-reports` opens the generic `ActionDialog` form; enable is one field among many, not one visible button.
- Nothing surfaces `nextReport` in Guided; the Manual `get_input_market` readout is the only place it appears (`tools/registry/markets.ts:2045`).

## Proposed UX

- **Market calendar card** at the top of the Market desk: a year strip with four markers (🌱 planting intentions · 📈 crop progress · 🐄 livestock on feed · ⚖ supply/demand), the next one highlighted, countdown text "Supply/demand report in 6 days · usual move ±1.8%" and a status pill `Reports on` / `Reports off`. Off shows one button: "Turn reports on".
- **Briefing sheet** on marker click: name, day, plain words ("How much grain exists versus how much is used"), the published band, last year's actual step if available, and an exposure block (bushels by crop from saleable lots, futures/option P&L, cash). One risk sentence: "A -1.8% corn move would change your 3,000 bu by about -$270. You need $X cash this week."
- **Scenario strip:** three quiet columns - favourable, flat, unfavourable - each with estimated lot-value change and contract P&L, headed "Estimate from the published band, not a forecast".
- **Choices:** Hold and watch (marks the card "watching"), Sell part (opens the sale wizard with the lot prefilled), Set a limit order and Hedge only when the engine tools are unlocked; disabled choices give a reason.
- **Night before:** an Inbox line "Supply/demand report tomorrow. You hold 3,000 bu corn." with the same actions, dismissible and re-openable.
- **Result card** after the evening close, in the journal and as a strip on the desk: "Crop progress report · corn -0.9% · close $4.71" then "Your 3,000 bu corn lot is worth about $1,380 less because of this report." Buttons: "Sell now" and "See board". If a spike or other event also moved prices that night, a second muted line separates "other market moves" from the report.
- **History:** a compact table in the Info desk or Market desk - day, report, band, realized step, what you did (held / sold N bu), and price after vs. your sale.
- **Empty state:** "Your first report is on day 90. Nothing to do yet except learn the calendar."

## Data and server needs

- Project `marketRhythmStatus` into `desks.market.rhythm`: `enabled`, `nextReport`, all four reports with day, crops and band, `appliedReports` and `appliedReportBps` (`market-rhythm.ts:136`).
- Extend the `marketReport` observation (`observe.ts:2514`) with `nextReportDay`, `bandBps` and the last applied step; keep it labelled as advisory (`settlementInput: false`).
- Add report deadlines to `context.deadlines` when reports are enabled so the Deadline tab and the suggestion engine see them.
- Attribution must use the actual close difference from consecutive `closeHistory` entries (`markets.ts:79`), not the raw bps, because the step is applied before the evening mean-reversion (`market-rhythm.ts:218`). Expose `beforeCents`/`afterCents` per crop for the report night.
- Exposures are already in `SaleableLots`, `marketPositions` and `finance.cashCents` (`protocol.ts`); the scenario math is arithmetic on the band and can live in `market-teach.ts`.
- The enable action is `manage_markets { action: 'enable' }`; add a one-click prefill instead of a new tool.

## Accessibility

- Countdowns are text ("2 days"), never only a shrinking bar.
- The calendar has a list view with the same information for screen readers and narrow screens.
- Result cards pair colour with an arrow and words ("▼ down 0.9%").
- Keyboard: calendar → briefing → action → confirm, with focus trapped in the sheet and returned to the marker on close.
- Reduced motion disables calendar pulses and number roll-ups; the result appears fully.
- Every percentage names its base ("corn close, vs yesterday") and the units of the lot it applies to.

## Player mental model and learnability

- **Prerequisites:** the student has a lot or contract exposed to a commodity and knows prices move.
- **Likely misconception:** a report predicts the market. The briefing must say the band is a historical tendency and the step can go either way.
- **First success:** read the calendar, open the first briefing, and see the result card attributed to the player's own bushels.
- **Teaching order:** watch a report, read band and exposure, choose hold or sell part, then read the scenario strip and history.
- **Safe practice:** the first report is read-only - watch and read the result - and sell-part choices appear only after it.

## Usability risks

- **Trading on the band as a forecast** - prevention: the band is labelled a past range and the strip is labelled an estimate; recovery: the result card shows the drawn step, never the expected one.
- **Missing the report day** - prevention: the countdown chip, the Deadline entry and the night-before Inbox reminder with actions; recovery: the result stays in the Inbox and history.
- **Thinking reports are on when they are off** - prevention: the status pill is always in the calendar header; recovery: one visible enable action, and no result is ever faked.
- **Attributing the whole night's price move to the report** - prevention: separate the report step from other market moves on the result card; recovery: the full close history is one click away.

## Emotional experience and pacing

- **Before:** anticipation - the calendar has a rhythm and everybody has a guess.
- **During:** a deliberate decision under a little pressure, never a panic.
- **After:** honesty - the step is what it is, and the attribution explains it.
- **Peak and ending:** the evening result card is the peak; the history table of what the player did each time is the ending. Remove regret-baiting over a report that moved the other way.

## Juice and feedback moments

- **Countdown to report** (level 1): the calendar chip counts days and highlights the next report; reduced motion: text only; sound: none.
- **Result card** (level 2): the drawn step and new close reveal together with the effect on the player's lots; reduced motion: all values at once; sound: none.
- **Scenario strip** (level 1): the three columns show estimated deltas; reduced motion: same; sound: none.

## Open questions

- Do students learn more from the pre-report briefing or from the post-report attribution?
- Should a report interrupt the sell dialog if the player ignored the calendar?
- Is a ± band motivating, or does it read as a promise when the actual step is smaller?

## Acceptance criteria

- [ ] A student can read the calendar and the result without reading JSON or a tool name.
- [ ] Sell-part and hedging choices keep the existing preview and confirmation before dispatch.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The four report days, their bands and the next countdown are visible before any decision.
- [ ] Whether reports are enabled is always displayed, and enabling is one visible action.
- [ ] The post-report card attributes the price change to the report and shows the new close.
- [ ] A player who does nothing gets the result in the journal, not a silent overnight change.
- [ ] Replaying the same seed reproduces the same report steps.

## Core dependencies (out of scope)

- The nightly market-rhythm advance and the seeded bounded step that move the close (`market-rhythm.ts:195`).
- Whether rhythm is on by default in a raw run; the UI must reflect the real state rather than assume it.
- The finance path that turns the changed close into cash or receivables when the player sells.
- Catalog data for report days, affected products and volatility bands.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The report day exists in the engine but not on the dashboard: `marketRhythmStatus` computes `nextReport.daysUntil` (`market-rhythm.ts:158`), yet `TurnContext` exposes only `marketReport.enabled` and `appliedReports`, and `MarketDesk` never reads them (`market-desk.tsx`).
  - `InfoDesk` tries to build a report-day strip from `marketReport` numeric day keys (`info-desk.tsx:169`), but the projection has no day keys, so the calendar is empty unless some record happens to carry a report day.
  - The step is invisible in the price chip: `advanceMarketRhythmNight` moves both `pricesCents` and `basePricesCents` (`market-rhythm.ts:221`), and the chip is `price - base` (`observation.ts:1069`), so the report cancels out of the day-over-day delta.
  - There is no pre-report exposure join, no scenario math, no result card and no history table.
  - `marketRhythmAlerts` are text-only and land in the Alerts tab (`journal-panel.tsx:346`); `buildSuggestions` has no report-aware suggestion, only a generic deadline nudge (`suggestions.ts:307`).
  - `market-reports` opens the generic `ActionDialog` form; enable is one field among many, not one visible button.
  - Nothing surfaces `nextReport` in Guided; the Manual `get_input_market` readout is the only place it appears (`tools/registry/markets.ts:2045`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
