# The market analyst - gameplay UX prompt

> Adapted from `prompts/plan-prompt/contractors-23-market-analyst.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels like a farmer with one phone call to make before the elevator closes: pay for a professional read on the market, decide whether to sell now or hold, and learn that a forecast is a probability, not a promise.

## Goals

- Teach the difference between a fact (today's price), a forecast (a probability) and a recommendation (a judgment someone is paid for).
- Make the fee, the one-day wait, the three-day freshness window and the owner-hours visible before the player buys advice.
- Show the analyst's honesty: it does not sell the commodity it recommends.
- Let the student compare the paid analyst with the free sources and decide whether the fee is worth it.
- Tie the report to real marketing choices: sell spot, use a co-op contract, consider basis or a forward contract, and read buyer reputation.
- Be explicit when a piece of advice cannot change a settlement in this build.

## Where it appears

- **Guided Farm:** the Market desk's "Need a read?" card, the Today card before a big sale, and the inbox when a report is delivered.
- **Manual:** the Advisors panel, the report reader, the marketing decision dialog and the action palette entries for request advice, read report, sell, contract and compare sources.
- **AI cockpit:** a Market Analyst job card with the fee, the lag, the report confidence and the model's sell/hold decision.

## Core loop

1. **Notice.** A lot is ready to sell, or a price move makes the player wonder whether to hold.
2. **Choose.** The player opens the Advisors panel and compares the market analyst (paid, 0.60 accuracy) with the free sources.
3. **Confirm.** The request dialog shows the fee, the one-day lag, the freshness window and the owner-hours before purchase.
4. **See.** Tomorrow the report arrives in the inbox with a price outlook, a confidence band, basis/contract notes and buyer-reputation guidance.
5. **Do next.** The player sells, contracts or holds, then reviews whether the advice helped.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Compare advisors | Market desk → Advisors | Commodity, question | Paid analyst vs free sources with cost, accuracy band and lag |
| Request advice | Advisor card → Request | Topic, commodity | Queued request with fee and owner-hours charged once |
| Read the report | Inbox or Advisors → Report | none | Forecast, confidence band, basis and reputation notes |
| Act on it | Report → Sell / Contract / Hold | Lot, channel, quantity | Pre-filled marketing dialog with the report pinned |
| Check freshness | Report header | none | Days remaining before the report is stale |
| Review the outcome | Marketing journal | Sale | Did the advice beat selling at request time? |

## Screens and panels

- **Advisors comparison tray.** Three cards side by side: Market analyst ($500, 1-day wait, 3-day useful window, usually right), Extension bulletin (free, slow, solid), Neighbour coffee (free, fast-ish, noisy). A "no conflict of interest" badge sits on the analyst card.
- **Request dialog.** Topic picker, fee, lag, owner-hours, freshness countdown after delivery and a confirm button that states the total cost.
- **Report reader.** A one-page brief with a headline, a price outlook with a confidence band, a "what could change this" list (price spike, supply shock, basis move), buyer-reputation notes and a plain "what this does not guarantee" footer.
- **Freshness chip.** Green "fresh, 3 days left", amber "use today", red "stale, request again" with the exact date.
- **Marketing decision dialog.** Sell spot, co-op contract, direct CSA or food hub, with the report's recommendation pinned beside the price table.
- **Buyer reputation card.** Standing band, what it changes about terms and how it was earned.
- **Marketing journal.** Each decision with the advice used, the price at request, the price at sale and the difference.
- **Empty states.** "No reports yet" explains the request flow; "No lots to sell" points to storage.

## Feedback and consequences

- The fee and the lag are stated before the request; the fee is charged once and shown in the ledger.
- The report is labeled as a forecast with a confidence band, never as a certainty.
- A stale report cannot be applied; the UI asks for a fresh request instead.
- If a recommendation cannot change a settlement in the current build, the report says "information only in this season" rather than offering a fake button.
- The outcome review compares the advice with simply selling at request time, so the student can judge the fee.

## Progression and unlocks

- The market analyst appears after the first harvest and first sale.
- Basis and forward-contract explainers unlock after the first co-op sale.
- Buyer reputation unlocks after the first contract.
- Options/HTA material is shown as a lesson and, where the build supports it, as a real action.

## Failure and recovery

- **Not enough cash:** the request card offers a free source instead and explains the trade-off.
- **Wrong phase or duplicate request:** a plain message, no charge, and the next valid action.
- **Stale report:** the apply buttons are disabled with a "request a fresh read" action.
- **Report contradicts the market:** the journal shows both and treats it as a learning moment, not a bug.
- **Fee charged without a report:** the request appears as pending with a retry and a support note; never silently lost.

## Workers and automation

- A foreman duty can "request a market read before a sale above $X" and route the report to the player for approval.
- The AI cockpit can run a "sell or hold" job that cites the report and shows its confidence.
- Owner-hours are shown in the crew workload bar like any other duty.

## Accessibility and comfort

- The comparison tray is a keyboard-navigable list with each card's cost and lag read in order.
- Confidence bands are described in words ("likely between $4.20 and $4.85") as well as drawn.
- Freshness uses text and date, not color alone.
- All prices show cents and the unit; charts have table alternatives.

## Acceptance criteria

- [ ] A student can compare the paid analyst with the free sources on cost, wait and usefulness.
- [ ] The fee and the one-day lag are shown before the request and charged exactly once.
- [ ] The report is clearly a forecast with a confidence band, not a guarantee.
- [ ] A stale report cannot be applied, and the UI offers a fresh request.
- [ ] Advice that cannot change a settlement is labeled as information only.
- [ ] The marketing journal shows whether the advice beat the price at request time.
- [ ] Buyer reputation explains what it changes.
- [ ] Every irreversible action has a preview and a confirmation.

## Core dependencies (out of scope)

- The accuracy/bias draw and the actual quality of the generated forecast.
- Price spike, supply shock, basis and buyer-standing data in the market simulation.
- Settlement support for advanced instruments (HTA/options) where not yet modeled.
- The owner-hours accounting and the scheduler's Night delivery.
