# Report day announcement - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/02-report-day-announcement-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine has four fixed report days with seeded bounded steps, an opt-in switch, a 7-day event alert and a persisted notice (`market-rhythm.ts:21-36,71-86,195-265,312-334`), and the dashboard exposes the opt-in through the generic `manage_markets` form plus a bare "Market report" engine slice. There is no calendar card, countdown chip, briefing, scenario strip, attributed result card or report history.

## What the prompt asks for

- Turn four fixed report days into a visible, learnable rhythm instead of hidden randomness.
- Teach that announcements move prices by a bounded amount, either way, and that being positioned is a choice.
- Give a pre-report decision (hold, hedge, sell part, do nothing) with a clear risk read.
- Show the result and its effect on offers within one evening, with direction and size attributed.
- Make the calendar reliable: reports fire once per year on their day, and the player can see whether the rhythm is on.
- Keep the lesson honest: a report is information, not guaranteed profit.
- Surfaces: Market calendar card, Deadline countdown chip, day-before suggestion, result card, the manual `manage_markets` form, report readout and history, AI decision card.
- Bounded quantities, a limit-order picker, an honest disabled reason, and full keyboard and 360 px support.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game` desks and wizards), Manual (`/play` tool index and forms), AI cockpit (`/ai` transcript and the RunDetail decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Four report days, crops and bands visible before a decision | no | partial | no | The engine table exists (`market-rhythm.ts:21-36`) and the `calendar` action returns it (`tools/registry/market-rhythm.ts:70-78`), but no desk card renders it and bands stay in bps. |
| Next-report countdown | no | no | no | `marketRhythmStatus` computes `nextReport.daysUntil` (`market-rhythm.ts:152-180`) but only `get_input_market` exposes it (`registry/markets.ts:2072-2075`); the 7-day alert is the only player-facing reminder (`market-rhythm.ts:312-334`). |
| Reports on/off always visible | partial | partial | no | `marketReport` is projected only when the seam is enabled (`observe.ts:4258-4270`) and rendered as a generic slice (`market-desk.tsx:1318-1322`); when off the desk is silent. |
| One action to enable reports | partial | yes | partial | Catalog action `market-reports` (`action-catalog.ts:786-792`) with labelled options (`action-fields.ts:264-269`), reachable as a quick-action chip (`market-desk.tsx:854-863`); no dedicated button. |
| Briefing: what it measures, band, exposure, risk | no | no | no | The tool returns ids, crops and bps only (`tools/registry/market-rhythm.ts:70-78`); no exposure summary is computed anywhere. |
| Scenario strip (favourable / flat / unfavourable) | no | no | no | No estimate surface exists; the drawn step lives only in persisted state (`market-rhythm.ts:249-252`). |
| Sell part before a report | yes | yes | partial | The guided sale wizard supports a bounded partial quantity with remainder (`grain-sale-wizard.tsx:72-85,217-239`), but no report briefing links to it. |
| Place a limit order | yes | yes | partial | `limit-order` fields are `productId`, `quantity`, `priceCents`, `expiresDay`, `inventoryLotId` (`action-fields.ts:405-408`); a generic form with no report context. |
| Hold and watch | no | no | no | There is no "watching" state; the report card cannot be marked held. |
| Result card with drawn step and new close | partial | partial | no | A notice string is appended (`market-rhythm.ts:256-263`) and shown in the Notices tab (`journal-panel.tsx:907-985`); no card and no old/new close. |
| Effect attributed to the player's lots | no | no | no | The notice names only the report and bps (`market-rhythm.ts:262`); no lot or dollar attribution exists. |
| Report history | no | no | no | Only an `appliedReports` count is projected (`observe.ts:4263`); per-report bps stay in state (`market-rhythm.ts:54-55,249-252`). |
| Honest off state (no faked report) | partial | partial | partial | No report is faked, but the calendar never says "Reports are off"; the alert list is simply empty (`market-rhythm.ts:318`). |
| Same seed, same report steps | yes | yes | yes | The step is a seeded draw inside the published band (`market-rhythm.ts:71-86`). |

## Gaps

- No Market calendar card: the desk shows prices, lots and events but no report strip, countdown or status pill (`market-desk.tsx:810-1475`).
- Reports are opt-in through a generic form; the desk never states that reports are off, because the `marketReport` slice is omitted when the seam is absent (`observe.ts:4258-4270`, `market-desk.tsx:1318-1322`).
- The `calendar` action returns the static table and alert **ids** only (`alerts: marketRhythmAlerts(state).map((alert) => alert.id)`, `tools/registry/market-rhythm.ts:70-78`); it omits the enabled state and the next report, so even the manual readout cannot answer "is the rhythm on, and when is the next one?".
- The 7-day alert is an `event` alert with a raw message `planting_intentions due in N day(s)` (`market-rhythm.ts:328-333`), shown in the Alerts tab (`journal-panel.tsx:741-796`), not a Deadline chip with an enabling action.
- The alert math uses `yearIndex * 365 + report.day` (`market-rhythm.ts:320-327`), so a report in the next calendar year never appears in the 7-day window across the year boundary; on the report day itself it reads "due in 0 day(s)".
- The report id and basis points are raw engine vocabulary: notices say "Scheduled supply_demand moved prices -37 bps" (`market-rhythm.ts:262`), and the Notices tab prints the raw notice id in mono beside it (`journal-panel.tsx:951-953`). No plain name or percent conversion reaches the player.
- The result is a toast-like notice, not a card with the old and new close, the affected crops or a "what this did to my lots" line.
- Because the report moves both `pricesCents` and `basePricesCents` (`market-rhythm.ts:217-233`), the board's `changeCents` (price minus base, `observation.ts:5687-5689`) does not reveal the report step at all; the notice is the only evidence, and the `Change` chip titles itself "Change vs base price" (`market-desk.tsx:283-292`).
- The "Market report" slice prints raw field names such as `appliedReports` and is rendered as a generic key/value readout (`market-depth.tsx:1398-1414`).
- No exposure math: the desk has saleable lots and contract rows but nothing joins them to the report's crops or band.
- No scenario estimates, no pre-report choice group, no "watching" state.
- No history table; only an applied count.
- No booking of a limit order from a briefing and no hedge entry that reflects unlock state.
- The day-before Inbox reminder and the "Today at the farm" suggestion do not exist; the suggestion engine reacts only to active market events (`suggestions.ts:381-392`).
- Report days are fixed to crops (corn, soybean, wheat, cattle, hog) while the player may hold none of them; nothing says "this report does not touch your lots" (`market-rhythm.ts:21-36`).
- Bands are stored in basis points with no player-facing +-% string; no frontend file even mentions a report id.
- The AI cockpit has no report decision card; the decision trace only groups `manage_markets` under "market" (`decision-trace.ts:83`).

## Proposed UX

- **Market calendar card.** A year strip with the four reports marked by plain name, the next one highlighted, `in 2 days · ±1.2% usual move`, a `Reports on` / `Reports off` pill and one action (`Enable reports` or `Open briefing`). It sits at the top of the Market desk, above the price board.
- **Report briefing sheet.** One page: plain name, day, what it measures in one sentence, `Usual move ±1.2% (past range, not a forecast)`, last year's step, and `Your exposure`: the lots and contracts in the affected crops with bushels and cash value, plus a one-line risk sentence.
- **Scenario strip.** Three columns - favourable, flat, unfavourable - each labelled `est.` and showing the change in lot value and contract P&L, never a promise.
- **Choice group.** `Hold`, `Sell part`, `Set order`, `Hedge` as one radio group; each option states its consequence in a line, and a disabled one names its reason inline ("Hedge - futures not unlocked yet").
- **Sell-part form.** Reuses the existing sale wizard prefilled with the lot and half the position; the remaining exposure is shown in bushels and estimated dollars.
- **Limit order.** Reuses the existing form with target defaulted to the current close, distance from the close in percent, and expiry defaulted to the next report day.
- **Result card.** On the evening of the report: report name, drawn direction and size as `+0.9%` / `-$1,380 across your lots`, old and new close, a "why this matters" line and `Sell now` / `See board` actions. It appears in the journal and as one toast.
- **Report history.** A table with date, band, realized step and what the player did; it also marks reports where the player held nothing.
- **Primary flow.** Calendar -> briefing -> choose -> preview -> confirm -> evening result -> history. The drawn step is never shown before the evening.
- **Empty state.** "Your first report is on day 90. Nothing to do yet except learn the calendar." with the calendar still visible.

## Data and server needs

- Project the report table (id, plain name, day, crops, band) and the next report into `MarketDeskView` (`protocol.ts:3257-3266`) from `MARKET_REPORTS` and `marketRhythmStatus` (`market-rhythm.ts:21-36,152-180`).
- Project `enabled` even when false; today the slice is omitted (`observe.ts:4258-4270`).
- Project per-report applied steps from `appliedReportBps` for history and attribution (`market-rhythm.ts:54-55,249-252`).
- A structured report notice: report id, plain name, bps, affected crops, old close and new close, instead of one formatted sentence (`market-rhythm.ts:256-263`).
- Exposure and scenario deltas computed from saleable lots, contracts and market prices on the server, never in the dialog.
- Convert basis points to a percent and to dollars once in the projection, with the unit carried.
- A "watching" flag or note persisted when the player chooses Hold.
- Hedge availability from the futures unlock state, so the disabled reason is real.
- Fix the year-boundary countdown in `marketRhythmAlerts` or project the countdown from `marketRhythmStatus.nextReport` instead.

## Accessibility

- Countdowns are text ("2 days"), never only a shrinking bar.
- The calendar has a list view with the same information for narrow screens and screen readers.
- Result cards pair colour with an arrow and words ("down 0.9%").
- Keyboard path: calendar -> report card -> briefing options -> action dialog -> receipt; Escape closes, a dirty form gets a discard guard, focus returns to the report card.
- Reduced motion disables the calendar pulse and number roll-ups.
- At 360 px the year strip becomes the list, the scenario strip stacks as three labelled rows, option rows keep 44 px targets, and axe is clean for serious/critical with the briefing open.
- Every scenario number carries `est.` as text, and the band is read as "past range", not a forecast.

## Player mental model and learnability

- **Prerequisites:** the student has a lot or contract exposed to a commodity and knows prices move.
- **Likely misconception:** a report predicts the market. The briefing must say the band is a historical tendency and the step can go either way.
- **First success:** read the calendar, open the briefing on the first report, and see the result card attributed to the player's own bushels.
- **Teaching order:** watch a report, read the band and exposure, choose hold or sell part, then read the scenario strip and the history.
- **Safe practice:** the first report is read-only (watch and read the result); sell-part choices appear only after it.

## Usability risks

- **Trading on the band as a forecast** - prevention: the briefing labels the band a past range and the strip as estimates; recovery: the result card shows the drawn step, not the expected one.
- **Missing the report day** - prevention: the countdown chip and a night-before Inbox reminder with enabling actions; recovery: the result stays in the Inbox and history.
- **Believing reports are on when they are off** - prevention: the calendar header always shows `Reports on` or `Reports off`; recovery: one visible enable action, and no result is ever faked.
- **Reading the scenario strip as a forecast** - prevention: each column is labelled `est.` with "can go either way", and the drawn step is withheld until the evening; recovery: history shows the actual step beside the player's choice.
- **Trust risk - a report turns a price with no visible cause** - prevention: the result card names the report and the dollar effect; recovery: each lot row can expand to show the step attribution.
- **A pre-report order dialog trapped on mobile** - prevention: a bottom sheet with Escape, a visible Close and a sticky action footer at 360 px; recovery: cancelling keeps the briefing state and the order stays visible in Orders.

## Emotional experience and pacing

- **Before:** anticipation - the calendar has a rhythm and everybody has a guess.
- **During:** a deliberate decision under a little pressure, never panic.
- **After:** honesty - the step is what it is, and the attribution explains it.
- **Peak and ending:** the evening result card is the peak; the history table of what the player did each time is the ending. Remove regret-baiting over a report that moved the other way.

## Juice and feedback moments

- **Countdown to report** (level 1): the calendar chip counts days and highlights the next report; reduced motion: text only; sound: none.
- **Result card** (level 2): the drawn step and new close reveal together with the effect on the player's lots; reduced motion: all values at once; sound: none.
- **Scenario strip** (level 1): favourable, flat and unfavourable columns show estimated deltas; reduced motion: same; sound: none.

## Open questions

- Do students learn more from the pre-report briefing or from the post-report attribution?
- Should a report interrupt the sell dialog if the player ignored the calendar?
- Is a ± band motivating, or does it read as a promise when the actual step is smaller?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The four report days, their bands and the next countdown are visible before any decision.
- [ ] Whether reports are enabled is always displayed, and enabling is one visible action.
- [ ] The post-report card attributes the price change to the report and shows the new close.
- [ ] A player who does nothing gets the result in the journal, not a silent overnight change.
- [ ] Replaying the same seed reproduces the same report steps.
- [ ] No raw tool name, JSON or report id appears on the calendar, briefing or result card; each report reads by its plain name.
- [ ] The briefing shows the current close, the player's exposure and the band in one place before any choice, and every scenario number carries an `est.` label.
- [ ] Sell-part and limit quantities are bounded by the position, unit-labelled and defaulted, and a disabled option states why on its face.
- [ ] A pre-report sale ends in an in-dialog receipt naming the report it ran ahead of, and `Do another` returns to the briefing.
- [ ] The calendar list view at 360 px has no horizontal overflow and axe is clean for serious/critical with the briefing open.

## Core dependencies (out of scope)

- The nightly market-rhythm advance and the seeded bounded step that actually move the close (`market-rhythm.ts:195-265`).
- Whether the rhythm is on by default in a raw run; the UI must reflect the real state rather than assume it.
- The finance path that turns the changed close into cash or receivables when the player sells.
- Catalog data for report days, affected products and volatility bands.
