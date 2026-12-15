# Price-forecast marketing - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/44-price-forecast-marketer-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Market desk already publishes a sourced price board with seasonal comparison, a store-or-sell carry table and a guided two-step sale with an itemized estimate, the Settlement desk reconciles the ticket against the posting, and the Info desk carries a report-day calendar and a per-topic forecast-error audit; but there is no Timing header, no forecast card with calibration, no information shop with value of information, no plan sheet with revisions, and no season review of the information bet.

## What the prompt asks for

- Read the market honestly: cash bid, change, seasonal and report context, noisy bids, weight-class advice, inventory and delivery windows.
- Buy information wisely: advice with source, bias and freshness; sensors and subscriptions with scope and cost; a value-of-information estimate before spending.
- Forecast and be scored: dated price forecasts with bounded retention, then MAE, RMSE and bias once the report closes - and an answer to what accuracy actually changes.
- Run a marketing plan: crop, acres and share validated, monthly targets versus actuals, revision history, and a plain explanation of the coherence grade.
- Time sales on the market rhythm: report days, seasonal steps, shocks and competitor effects visible before the sale, not after.
- Execute well: graded-lot quotes, delivery bookings and windows, receivables and collections, missed-window standing and penalties, once-only settlement.
- Reconcile the information bet: did advice, sensors and subscriptions pay for themselves across accurate, inaccurate and no-information seasons.
- Screens: Timing header, information shop, forecast card, plan sheet, report calendar, sale wizard, receivables tray, season review and an empty state.
- Feedback: pre-commit previews, warnings, never-hidden facts, an in-dialog receipt that stays until dismissed, and a deal block the receipt reconciles against line by line.
- Accessibility: keyboard path, no colour-only price moves, units everywhere, chart text summaries and table toggles, reduced motion, 8th-grade copy, 360 px stacking and axe-clean dialogs.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Read the market: bid, change, seasonal context, closes, carry | yes | partial | no | Price board with source badge, unit, day and change (`market-desk.tsx:830-898`); seasonal delta and band (`market-desk.tsx:406-462`); store-or-sell carry table (`market-desk.tsx:479-575`) |
| Weight-class advice, delivery windows | no | partial | no | No weight-class row on the desk; delivery bookings only in the Settlement desk table (`settlement-desk.tsx:394-487`) |
| Advice with source, bias and freshness | partial | partial | no | `MarketingSignals` shows topic, estimate label, accuracy, bias, expiry, stale days and conflict of interest (`market-depth.tsx:719-760`) - buried low in the right column |
| Sensors, subscriptions and value of information | partial | yes | no | Info desk sensor/subscription categories (`info-desk.tsx:28-37`); `get_value_of_information` is an engine tool (`registry/info-value.ts:80`) with no UI chip |
| Forecast submission, bounded and defaulted | partial | yes | no | `submit_forecast` is a generic catalog action (`action-catalog.ts:838-842`, `action-fields.ts:729-733`); no dedicated card |
| Calibration: MAE, RMSE, bias, pending rows | partial | partial | no | One mean-error column per topic (`info-desk.tsx:2048-2113` via `forecastSkill`, `sensor-plan.ts:539-588`); open forecasts listed with p10-p90 and open/error (`market-depth.tsx:762-780`) |
| Marketing plan sheet with revisions and coherence grade | no | no | no | Only "Plan <status> · N targets" (`market-depth.tsx:710-718`); no plan sheet anywhere |
| Report-day calendar and rhythm | partial | partial | no | 14-day report calendar strip and list (`info-desk.tsx:2012-2046`); no per-crop tie, shock overlay or "rhythm disabled" note |
| Sale execution: lot, quote, fees, net, delivery | yes | yes | partial | `GrainSaleWizard` lot/quantity/channel/ticket/ladder/moisture gate (`grain-sale-wizard.tsx:99-286`); `SaleableLots` (`market-depth.tsx:55`); buyer board (`market-depth.tsx:255`) |
| Settlement reconciliation, standing, receivables | partial | partial | no | Ticket vs posted with mismatch copy (`settlement-desk.tsx:550-600`); receivables ledger (`contract-book.tsx:253-291`); standing read (`settlement-desk.tsx:89-96`) |
| Missed-window standing and penalty card | no | partial | no | Delivery rows show status, due day and next action (`settlement-desk.tsx:429-482`); no standing/penalty/rebook card |
| Season review of information spend vs timing | no | no | no | `season-recap.ts` carries no forecast or information section |
| Empty state | no | no | no | Generic "no records" lines only |

Legend: yes = the requirement is fully available in that surface; partial = a named piece is available but the core of the requirement is missing; no = nothing in that surface supports it.

## Gaps

- No Timing header. The Market desk opens on six count chips (`market-desk.tsx:704-725`); there is no strip that combines the cash bid with a change arrow, report countdown, last forecast score, plan progress, inventory ready and receivables due.
- Information is not a shop. Advice sits inside the marketing signals block (`market-depth.tsx:719-760`), and sensors/subscriptions are record categories (`info-desk.tsx:28-37`); nothing presents name, scope, freshness, cost and expected noise reduction on one card, and the value-of-information tool has no visual entry.
- The forecast experience is a generic form. `submit_forecast` appears only through the action catalog (`action-catalog.ts:838-842`); there is no forecast card listing subject, date and value, and no calibration panel with an error chart and a table view.
- Calibration is a single mean-error column (`info-desk.tsx:2048-2113`). There is no MAE/RMSE/bias split, no per-forecast row, and no pending state with its close date.
- The marketing plan is a status word and a target count (`market-depth.tsx:710-718`). There is no plan sheet, no crop/acres/share validation, no revision timestamps and no coherence-grade explanation.
- The report calendar (`info-desk.tsx:2012-2046`) is not tied to a crop and does not show shocks or competitor effects beside the report days; the "enable report days" action field (`action-fields.ts:261`) has no enabled/disabled state on the desk.
- Sale execution is split across three surfaces: the wizard estimates (`grain-sale-wizard.tsx:99-286`), the Settlement desk tables deliveries (`settlement-desk.tsx:394-487`) and the Contract book holds receivables (`contract-book.tsx:253-291`). No single sale card carries the missed-window consequence and the rebook path.
- Nothing reconciles the information spend: no season review sets forecast accuracy and realized timing beside a no-information control.

## Proposed UX

- **Timing header (top of the Market desk):** one quiet strip - cash bid for the selected crop with arrow + signed change + word, "report in N days" with the date written out, last forecast score with its close date, plan progress "3 of 5 targets", saleable inventory, receivables due. Each item is a link to its layer; nothing expands in place.
- **Price board:** keep the existing board and seasonal detail, but add a noisy/quiet badge and a p10-p90 band per crop; the weight-class advice becomes one labelled line under the bid, never a separate panel.
- **Information shop (drawer from the Timing header):** three groups - Advice, Sensors, Subscriptions. Each card shows name, scope, freshness, cost, expected noise reduction and a value-of-information chip labelled "estimate" with its assumptions (noise, horizon) in a footnote. The button reads "Buy for $X"; cash after is beside it. Covered items say "already covered by your subscription" and show the net value.
- **Forecast card (compact strip under the header):** open forecasts as rows - subject, date written out, value with unit, "closes report day N" or the score - plus a Calibration expander with MAE, RMSE, bias, sample count, a small error chart with a table toggle and pending rows.
- **Plan sheet (one dialog):** crop picker, acres, share, monthly targets, actual sales, revision list with timestamps and a one-line "what the coherence grade measures". Validation is inline; the grade never appears as a bare number.
- **Report calendar:** per-crop report days for the next 14 days with shock and competitor overlays, the remaining window, and a note plus Enable button when the rhythm is off.
- **Sale wizard:** keep lot/quantity/channel; add outlet comparison (base, discounts, freight, net), a delivery-window countdown, and a standing/penalty block with a Rebook action when a window was missed. The estimate ticket and the settlement receipt share the same fee lines.
- **Receivables tray:** amounts, due dates and collection state, one row per buyer, opening the contract book rather than duplicating it.
- **Season review:** three lines - information spend, forecast accuracy, timing outcome versus the plan and versus a no-information control - each with its units and a one-sentence lesson.
- **Primary flow:** read the header -> sell one load -> write a forecast -> see it score -> buy one piece of information -> run the plan through a report day -> review the season.
- **Empty state:** "No information yet. The shop lists advice, sensors and subscriptions; a forecast costs nothing but your honesty."

## Data and server needs

- The desk already carries `desks.market.recentCloses`, `futuresCurve`, `supplyShocks` and `spikeMultiplier` (`market-desk.tsx:591-595`) and `sales.marketing` with `adviceSignal` and `forecasts` (`market-depth.tsx:687-780`); add per-variable calibration fields (MAE, RMSE, bias, resolved count, pending close date).
- Project `get_value_of_information` (`registry/info-value.ts:80`) as a structured estimate with its assumptions instead of a client-side guess.
- Project the report calendar per crop with shock and competitor overlays and an enabled/disabled rhythm flag, rather than a flat day set.
- Project plan revisions (crop, acres, share, targets, actor, timestamp) and a coherence grade with its components and a plain-language definition.
- Add delivery-window countdown, standing, penalty and a rebook action to the sale view; the delivery projection already feeds the Settlement table (`settlement-desk.tsx:394-487`).
- Expose receivables due dates and collection state on the contract book, which already lists amounts (`contract-book.tsx:253-291`).
- The season review needs a server aggregation of information spend, forecast error and timing outcome, with a no-information baseline only if the engine keeps one.

## Accessibility

- Keyboard path: Market desk -> Timing header -> card -> dialog -> confirm; the desks already implement roving tablists with arrow/Home/End keys (`settlement-desk.tsx:236-254`) - reuse that for the forecast card and shop.
- Price moves carry an arrow, a sign and a word, not just the success/destructive colour at `market-desk.tsx:271-280`.
- Units everywhere: $/bu, ¢/bu, %, bu, and dates written out; the unit-mixing warning (`market-desk.tsx:899-905`) is the precedent.
- The closes sparkline has only an aria-label today (`market-desk.tsx:313-318`); add a text summary and make the existing close table the toggle target.
- Reduced motion stops bid ticks and count-ups; values appear final. Sound is opt-in, one voice at a time.
- 8th-grade copy; "basis", "report day", "noise", "calibration", "MAE" and "value of information" are explained on first use (basis and futures already exist at `glossary.ts:404` and `:411`).

## Player mental model and learnability

- **Prerequisites:** prices move; better information can improve a decision; a prediction can be wrong and measured.
- **Likely misconception:** that the price board is the truth and advice is free - or that a good forecast makes money by itself. The board keeps its source badge and day (`market-desk.tsx:838-879`), advice keeps bias and freshness, and the plan says only a sale earns money.
- **First success:** submitting one forecast and seeing it scored after the report.
- **Teaching order:** read a bid -> sell a load -> write a forecast -> see the score -> buy one piece of information -> run a plan through a report day.
- **Safe practice:** practice mode; a forecast is free to be wrong; a sale is previewed before confirm.

## Usability risks

- **Advice is trusted as neutral truth** - prevention: source, bias and freshness on every advice card (`market-depth.tsx:719-760`); recovery: the calibration panel shows the player's own error.
- **A forecast is thought to move the market** - prevention: the card is styled as the player's notebook with a "does not move prices" line; recovery: the report-day step is shown separately.
- **A single noisy bid is over-trusted** - prevention: a noisy label and a range on the bid; recovery: a subscription or sensor visibly narrows the band.
- **Value of information is read as a promised return** - prevention: an "estimate" label with assumptions inline; recovery: the season review sets it beside realized timing.
- **An open forecast is read as already scored** - prevention: the row says "closes on report day N" and leaves the score empty; recovery: calibration lists it as pending with its close date.
- **A missed delivery window is only a toast** - prevention: the countdown sits on the sale card; recovery: a standing/penalty card with rebook.

## Emotional experience and pacing

- **Before:** curiosity and a little humility - the market owes you nothing.
- **During:** the focus of reading signals, spending carefully and committing to a forecast.
- **After:** satisfaction when the score matches your sense of the market; learning when it does not.
- **Peak and ending:** the first report day where the forecast and the sale both make sense is the peak; the season review comparing informed and uninformed timing is the ending. Remove the illusion of clairvoyance - the reward is calibration, not luck.

## Juice and feedback moments

- **Forecast scored** (level 2): the error settles onto the card beside your running average; reduced motion: final value; sound: a soft pencil tick, opt-in.
- **Report-day step** (level 1): one bid tick with a neutral tone; reduced motion: static value with an arrow; sound: none.
- **Sale settled** (level 2): the ticket lines settle and the net counts to its value; reduced motion: final numbers; sound: a soft coin, opt-in.
- **Information purchase** (level 1): the noise band visibly narrows; reduced motion: static narrower band; sound: none.
- **Season review** (level 3, milestone): the calibration line draws against the no-information control; reduced motion: a static comparison table; sound: one warm chime, opt-in.

## Open questions

- Should a forecast ever earn a small reward, or is the score enough for learning?
- Is value of information useful to a beginner, or does it need a worked example first?
- Does a no-information control season teach more than a comparison chart?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every bid and advice item shows its source, freshness and a noisy/stale label.
- [ ] A forecast shows subject, date and value, and its score appears only after the report closes.
- [ ] The plan sheet validates crop, acres and share, keeps revision history and explains what the coherence grade measures.
- [ ] Report-day steps are visible before a sale and tied to the crop.
- [ ] The sale ticket itemizes every fee and marks settled versus estimate.
- [ ] A missed delivery window shows the standing and penalty effect and a rebook path.
- [ ] The season review separates information spend, forecast accuracy and realized timing outcome.
- [ ] No raw tool name, JSON or market id appears on the Timing header, forecast card or sale wizard.
- [ ] Every information purchase and sale input is bounded and defaulted (term, quantity, lot) with cost or net, cash after and an estimate-labelled value of information before confirm.
- [ ] The forecast form defaults to the current bid, bounds the date to the scoring window and refuses an out-of-window date with the valid range in words.
- [ ] The sale preview and the settlement receipt show the same fee lines and net.
- [ ] At 360 px there is no horizontal overflow, axe reports no serious/critical violations, and a test names the rule that a forecast never moves the market.

## Core dependencies (out of scope)

- Market prices, seasonal factors, report-day steps, supply shocks and competitor effects are engine simulation.
- Advice bias and freshness, sensor and subscription noise multipliers and their costs are engine/catalog rules.
- Forecast retention, deterministic close replay and calibration math are engine processes; forecasts never feed prices.
- Sale quotes, grade, moisture, fees, delivery penalties, standing and collections are engine settlement.
- Any value the engine does not publish (the future price) keeps an honest unavailable state instead of a UI estimate.
