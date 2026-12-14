# Price-forecast marketer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/44-price-forecast-marketer-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - almost every engine verb behind the loop exists (cash bid, advice, sensors, subscriptions, portfolio summary, forecast submission and calibration, marketing plan, report calendar, sale and haul wizards, settlement desk), and the Market and Info desks surface fragments of them, but there is no Timing header, no information shop with a value estimate before purchase, no forecast card or calibration card, no plan sheet and no season timing review.

## What the prompt asks for

- A Timing header over the Market desk: cash bid with a change arrow, report countdown, last forecast score, plan progress, inventory ready and receivables due.
- Read prices honestly: current price, seasonal and report context, noisy cash bids, weight-class advice, inventory and delivery windows.
- Buy information wisely: advice with source, bias and freshness; sensors and subscriptions with cost, scope and expected noise reduction; a value-of-information chip labelled an estimate before spending.
- Forecast and be scored: submit a dated forecast with a bounded range, then see MAE, RMSE and bias once the report closes, and know whether accuracy changes anything beyond a score.
- Run a marketing plan: record, revise and inspect crop, acres, share and targets, with revision history and a one-line explanation of the coherence grade.
- Time sales on the rhythm: report days, seasonal steps, shocks and competitor effects visible before the sale.
- Execute well: graded-lot quotes, delivery bookings, receivables, missed-window standing and penalties, once-only settlement.
- Reconcile the information bet: did sensors, subscriptions and advice pay for themselves across accurate, inaccurate and no-information seasons.
- Guided Farm gets a Market desk with the Timing header, information shop, forecast card, plan sheet, report calendar, sale wizard and receivables tray; Manual keeps the tool groups brief; the AI cockpit is a job view with codes.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Timing header (bid, report countdown, forecast score, plan progress) | no | no | no | Market header is six count chips only (`market-desk.tsx:539-545`); no bid, countdown, score or plan progress |
| Read a price and its trend | partial | partial | no | Price board with change (`market-desk.tsx:606-637`); Season position text trend (`market-desk.tsx:269-335`, `market-teach.ts:118-156`) |
| Read the cash bid for a crop or lot | partial | partial | no | `manage_markets` action `bid` exists (`market-rhythm.ts:86-130`) but is reachable only as a generic quick-action form |
| Report-day calendar | partial | partial | no | Info desk calendar strip and next ten report days (`info-desk.tsx:695-733`); `manage_markets` action `calendar` (`market-rhythm.ts:66-76`) |
| Advice with source, bias, freshness | yes | partial | no | Advice card (`market-depth.tsx:494-525`); advice reads (`info-desk.tsx:645-690`); `AdviceSignalView` (`protocol.ts:748-760`); `get_advice` (`info-advice.ts:238`) |
| Own sensors and subscriptions | partial | yes | no | Sensor table and coverage matrix (`info-desk.tsx:469-577`); subscriptions with expiry (`info-desk.tsx:579-644`); `buy_sensor`/`subscribe` (`info-economy.ts:274`, `:453`) |
| Value-of-information chip before buying | no | no | no | `get_value_of_information` is descriptive only (`info-value.ts:80-217`); no pre-purchase estimate or chip anywhere |
| Submit a forecast (point, range, target day) | partial | partial | partial | Quick action `forecast` (`action-catalog.ts:590-596`) opens the generic `ActionDialog`; `submit_forecast` accepts subject, target day, p10/p90 (`info-economy.ts:1158-1329`) |
| Per-forecast status, realized close, error | no | no | no | At most four rows, `resolved`/`error` only (`market-depth.tsx:526-541`); `ForecastView` drops target day, range, unit and status (`protocol.ts:762-770`, `observation.ts:270-278`) |
| Calibration in plain language | partial | partial | no | Info desk skill audit shows counts and a unitless mean error (`info-desk.tsx:734-790`, `sensor-plan.ts:377-425`); `get_forecast_calibration` returns MAE, RMSE, bias and coverage (`info-economy.ts:1331-1377`) |
| Marketing plan sheet with targets and revisions | partial | partial | no | Only `planStatus` and target count (`market-depth.tsx:486-490`); `set_marketing_plan` (`info-value.ts:71-79`), `get_marketing_plan` (`info-economy.ts:1133-1152`) |
| Sale wizard, delivery, haul and settle | partial | partial | no | Guided sale (`grain-sale-wizard.tsx:13-172`, `market-desk.tsx:670-686`); haul and settle wizard (`haul-settle-wizard.tsx:13-243`) |
| Receivables and settlements | partial | partial | no | Settlement desk tabs, tickets and contracts (`settlement-desk.tsx:183-330`); settlement recap (`settlement-plan.ts:411`) |
| Season timing review (informed vs uninformed) | no | no | no | Season recap lists generic money rows (`season-recap.tsx:50-120`, `season-recap.ts:295`); no information spend or timing outcome |
| AI cockpit job view with codes | no | no | partial | AI screen shows a log and timeline only (`AIScreen.tsx:98-101`, `:806-840`); rejections are raw text via `explainCode` (`language.ts:44-53`) |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- No Timing header: the first thing the prompt asks for has no component, and the bid/countdown/score/progress facts are never assembled (`market-desk.tsx:539-545`).
- No information shop: sensors and subscriptions are read on the Info desk but there is no cost/scope/expected-noise card, no value-of-information estimate and no advice-source comparison before spending (`info-desk.tsx:469-644`; `info-value.ts:80-217` is descriptive only).
- The forecast loop is a generic schema form (`action-catalog.ts:590-596`): no subject picker from `priceForecastSubjects`, no range coaching, no preview of what the range would have scored, no pending/scored/unscorable chip (`market-depth.tsx:526-541`, `protocol.ts:762-770`).
- Calibration exists only as an Info-desk count table with a unitless mean error; there is no MAE/RMSE/bias sentence, no coverage, no window and no chart against closes (`info-desk.tsx:734-790`, `sensor-plan.ts:377-425`).
- The plan is one line of status plus a target count (`market-depth.tsx:486-490`); there is no sheet, no revision history and no explanation of what the coherence grade measures.
- Report days are readable (`info-desk.tsx:695-733`) but not tied to a crop, a price step or a sale decision; the market rhythm can be enabled only through a tool form (`market-rhythm.ts:56-64`).
- The sale wizard (`grain-sale-wizard.tsx:35-39`) filters channels to `sell_spot|sell_direct|sell_product`, so a forward contract, delivery booking and haul are split across other desks and wizards with no single ticket.
- The receivables view is a records list; there is no tray with due dates and collections tied to a sale (`settlement-desk.tsx:183-330`).
- No season review reconciles information spend, forecast accuracy and realized timing; the recap is generic money rows (`season-recap.tsx:50-120`).
- `language.ts:3-46` has no market, forecast or information codes, so refusals fall back to underscored words (`language.ts:44-53`).

## Proposed UX

- **Market desk -> Timing header:** a strip of labelled chips - cash bid for the selected crop with an arrow, sign and word ("+4¢/bu, up"), "Report day in 3" with the crop, "Forecast: 2 pending · last miss 6¢", "Plan 60% sold", "1,240 bu ready", "Receivable $4,180 due day 184". Every chip is a button that opens its card.
- **Information shop** (a Market desk card or a dialog): three sections - Advice, Sensors, Subscriptions - each card showing cost, scope, owner hours, what noise it reduces and a value chip marked "estimate" ("~$310 expected value this season"). Advice cards name source, bias hint and freshness ("observed day 176, expires day 183"). The value chip is rendered only from the engine's published figures; otherwise it reads "value not estimated".
- **Forecast studio** dialog: subject picker (crop plus unit plus current close), a close-history strip with min/max labels, a target-day input printing "day 180 · in 42 days", low/point/high inputs with a width sentence ("your range is 8% wide; 30-day moves were 4-11%"), a read-only "what this range would have scored" preview, and one Submit.
- **My forecasts** table: crop and unit, target day, point, range, a status chip (`Pending until day N`, `Scored`, `Not scored: no price`), realized close, miss in ¢ and %, and a neutral verdict ("6% high; try widening"). Row actions `Details` always, `Plan sale` on a scored row.
- **Calibration card:** "Average miss 6¢/bu · usually 2% too low · 7 scored · range covered 5 of 7" with a `What this means` expander that defines MAE, RMSE, bias and coverage with one worked example each, and a small band-versus-close chart with a table toggle.
- **Plan sheet** dialog: crop, acres, share, monthly targets, actual sales, a revision list with timestamps, and the sentence "Coherence grades how well your targets match the market rhythm you sold into - it is not a profit score."
- **Report calendar card:** report days by crop on a 14-day strip, the remaining window, shocks in play, competitor effects, and an Enable rhythm button with a note when it is off.
- **Sale flow:** keep the guided sale, but carry the forecast card's crop and target into it; the ticket shows lot, graded quote, outlet comparison, fees, net, delivery window and the settled stamp.
- **Receivables tray:** amount, due day, days left, source contract or ticket, and a Collect action.
- **Season timing review:** information spend by source, forecast accuracy, timing outcome versus the plan, and versus a no-information control when the engine publishes one.
- **Empty state:** "No information yet. The shop lists advice, sensors and subscriptions; a forecast costs nothing but your honesty."
- Primary flow: read the Timing header -> open the shop -> compare two advice sources -> buy one sensor -> open the forecast studio -> set a point and range -> read the width sentence -> submit -> see Pending with its scoring day -> return after the close -> read the scored row and the calibration card -> plan a sale -> settle the ticket.

## Data and server needs

- Extend `ForecastView` (`protocol.ts:762-770`) with `variable`, `subjectId`, `unit`, `targetYearIndex`, `targetDay`, `submittedDay`, `p10`, `p90`, `status` (`pending|scored|unscorable`), `realizedValue` and `error`; include them in `FORECAST_KEYS` (`observation.ts:270-278`).
- Derive status server-side from the same resolver as `forecastCalibrationReport` (`marketing-plan.ts`) so the client never decides whether a forecast is scored.
- Project `priceForecastSubjects` and the crop price unit for the picker, and the recent closes already in `MarketDeskView` (`protocol.ts:968-974`) for the strip.
- Project a calibration summary per variable plus a server-generated plain-language sentence from `byVariable`, so wording is not invented from raw numbers.
- Publish a value-of-information figure per purchase candidate from `get_value_of_information` (`info-value.ts:80-217`) or an explicit "not published" state; the UI must not estimate one.
- Add plan detail (targets, revisions, coherence explanation) to `MarketingView` (`protocol.ts:772-777`) and a `forecastDue` deadline or inbox line when a target day is near.
- Project report days with crop and price-step context, and a receivables list with due day and status.
- Map forecast, market and information refusal codes in `language.ts` with the next valid action.

## Accessibility

- Keyboard path: Market desk -> Timing chip -> card -> dialog -> confirm; each dialog traps focus and restores it to its chip.
- No colour-only price moves or forecast verdicts: arrow, sign and word on every row ("+4¢/bu, up"; "scored, 6% high").
- Units everywhere: $/bu, ¢/bu, %, bu, days and written-out dates in the bid, forecast, calibration and plan.
- Charts (close strip, band versus close) have a text summary and a data-table toggle.
- Reduced motion turns off ticking bids and count-ups; values appear final.
- 8th-grade copy; "basis", "report day", "noise", "calibration", "MAE" and "value of information" get first-use glossary entries.

## Player mental model and learnability

- **Prerequisites:** prices move day to day; better information can improve a decision; a prediction can be wrong and measured.
- **Likely misconception:** that the price board is the truth and advice is free, or that a good forecast makes money by itself. The shop must show source bias and freshness, the forecast card must separate a score from a sale, and the plan must show that only a sale earns money.
- **First success:** submitting one forecast and seeing it scored after the report, with the miss printed against the range.
- **Teaching order:** read a bid -> sell a load -> write a forecast -> see the score -> buy one piece of information -> run a plan through a report day.
- **Safe practice:** practice mode; a forecast is free to be wrong; a purchase is previewed with its value; a sale is previewed before confirm.

## Usability risks

- **Advice is trusted as neutral truth** - prevention: every advice card names its source, bias hint and freshness, and the value chip is labelled an estimate; recovery: the player's own calibration shows the error.
- **A forecast is thought to affect the market** - prevention: the forecast card is visually yours, separate from the engine price board, with a "does not move prices" note; recovery: the report-day step is shown as its own event.
- **A single noisy bid is over-trusted** - prevention: the bid carries a noisy label and a range, and a sensor or subscription visibly narrows it; recovery: the calibration of your own forecasts.
- **A missed delivery window is only a toast** - prevention: the window countdown lives on the sale card and the receivables tray; recovery: a standing and penalty card with a rebook path.

## Emotional experience and pacing

- **Before:** curiosity and a little humility - the market owes you nothing.
- **During:** the focus of reading signals, spending carefully and committing to a forecast.
- **After:** satisfaction when the score matches your sense; learning when it does not.
- **Peak and ending:** the first report day where your forecast and your sale both make sense is the peak; the season review that compares informed and uninformed timing is the ending. Remove the illusion of clairvoyance - the game rewards calibration, not luck.

## Juice and feedback moments

- **Forecast scored** (level 2): the realized close lands on the strip inside or outside the band and the miss settles next to your average; reduced motion: static marker and numbers; sound: a soft pencil tick, opt-in.
- **Report-day step** (level 1): the bid ticks one notch with a neutral tone; reduced motion: static value with an arrow; sound: none.
- **Sale settled** (level 2): the ticket lines settle in order and the net counts to its value; reduced motion: final numbers; sound: a soft coin, opt-in.
- **Information purchase** (level 1): the noise band on the covered field visibly narrows; reduced motion: static narrower band; sound: none.

## Open questions

- Should a forecast ever earn a small reward, or is the score enough for learning?
- Is value of information useful to a beginner, or does it need a worked example before it means anything?
- Does a no-information control season teach more than a comparison chart?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every bid and advice item shows its source, freshness and a noisy or stale label.
- [ ] A forecast shows subject, unit, date, value and range, and its score appears only after the report closes.
- [ ] Pending forecasts are never displayed as scored, and unscorable ones name the missing close.
- [ ] The plan sheet validates crop, acres and share, keeps revision history, and explains what the coherence grade measures.
- [ ] Report-day steps are visible before a sale and tied to the crop.
- [ ] The sale ticket itemizes every fee and marks settled versus estimate.
- [ ] A missed delivery window shows the standing and penalty effect and a rebook path.
- [ ] The season review separates information spend, forecast accuracy and realized timing outcome.

## Core dependencies (out of scope)

- Market prices, seasonal factors, report-day steps, supply shocks and competitor effects are engine simulation.
- Advice bias, freshness, sensor and subscription noise multipliers and their costs are engine and catalog rules.
- Forecast retention, deterministic close replay and calibration math are engine processes; forecasts never feed prices.
- Sale quotes, grade, moisture, fees, delivery penalties, standing and collections are engine settlement.
- Any value the engine does not publish (for example the future price, or a value-of-information figure) keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-15-scenario-personas-business.md`): desk KPI chrome; inbox receipt with state hash/NAV/entity refs.
- **Still open:**
  - No Timing header: the first thing the prompt asks for has no component, and the bid/countdown/score/progress facts are never assembled (`market-desk.tsx:539-545`).
  - No information shop: sensors and subscriptions are read on the Info desk but there is no cost/scope/expected-noise card, no value-of-information estimate and no advice-source comparison before spending (`info-desk.tsx:469-644`; `info-value.ts:80-217` is descriptive only).
  - The forecast loop is a generic schema form (`action-catalog.ts:590-596`): no subject picker from `priceForecastSubjects`, no range coaching, no preview of what the range would have scored, no pending/scored/unscorable chip (`market-depth.tsx:526-541`, `protocol.ts:762-770`).
  - Calibration exists only as an Info-desk count table with a unitless mean error; there is no MAE/RMSE/bias sentence, no coverage, no window and no chart against closes (`info-desk.tsx:734-790`, `sensor-plan.ts:377-425`).
  - The plan is one line of status plus a target count (`market-depth.tsx:486-490`); there is no sheet, no revision history and no explanation of what the coherence grade measures.
  - Report days are readable (`info-desk.tsx:695-733`) but not tied to a crop, a price step or a sale decision; the market rhythm can be enabled only through a tool form (`market-rhythm.ts:56-64`).
  - The sale wizard (`grain-sale-wizard.tsx:35-39`) filters channels to `sell_spot|sell_direct|sell_product`, so a forward contract, delivery booking and haul are split across other desks and wizards with no single ticket.
  - The receivables view is a records list; there is no tray with due dates and collections tied to a sale (`settlement-desk.tsx:183-330`).
  - No season review reconciles information spend, forecast accuracy and realized timing; the recap is generic money rows (`season-recap.tsx:50-120`).
  - `language.ts:3-46` has no market, forecast or information codes, so refusals fall back to underscored words (`language.ts:44-53`).
- **Verification:** spot-checked in source: `MarketDesk` (`market-desk.tsx:577`) and `MarketBoard` (`common/game-flows.tsx`, used by `office-dialog.tsx`) are present.
