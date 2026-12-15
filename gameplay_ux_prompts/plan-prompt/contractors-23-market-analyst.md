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

- **Request controls:** topic is a picker of the questions the desk can answer, commodity is a picker of the lots you hold, and the request button states the exact cost ("$500 and 0.25 owner-hours, report tomorrow") so no number is hidden behind a generic "Request".
- **Pickers over ids:** lots, commodities and channels are chosen by name and quantity; a lot id appears only beside the product in a hover title.
- **Prices and bands:** every price is dollars per unit with cents ("$4.52/bu"); the confidence band is written as words plus a range, never a lone percentage.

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
- **Report receipt:** a delivered report opens as its own page with a "Fee charged: $500" line, the confidence band, the freshness date and the pinned recommendation, so the spend and the read are seen together.
- **Deal before commitment:** the request dialog shows the fee, the owner-hours, the one-day lag and the freshness window expiring on a dated chip before the player confirms.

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
- The comparison tray and request dialog are keyboard navigable: arrow keys move between source cards in order, focus starts on the topic picker, Escape closes and returns focus to the tray.
- At 360 px the three advisor cards, the report brief and the marketing dialog stack in one column with no horizontal overflow; the "Request" and "Apply to sale" buttons are 44 px targets.
- Axe reports no serious or critical violations with the report reader and marketing dialog open; the freshness chip's accessible name includes the exact date and the word "stale" when red.

## Player mental model and learnability

- **Prerequisites:** the student can read today's elevator price, knows a lot can be sold or contracted, and has seen sale lines in the marketing journal.
- **Likely misconception:** a paid forecast is a promise. The report reader must label the analyst's 0.60-accuracy output as a probability with a confidence band, beside today's settled price.
- **First success:** request one read on a ready lot, see the $500 fee and one-day lag in the confirm dialog, then apply the report to a sell dialog with the recommendation pinned.
- **Teaching order:** free sources, the fee and lag, forecast versus fact versus recommendation, basis and contracts, buyer reputation, the outcome review.
- **Safe practice:** the compare tray and the "information only" report let the student rehearse before committing a lot; a hold decision costs nothing irreversible.

## Usability risks

- **Buying advice without noticing the fee or owner-hours** - prevention: the request button states "$500 and 0.25 owner-hours, report tomorrow"; recovery: the pending card can be cancelled before delivery.
- **Applying a stale report** - prevention: the freshness chip turns red with the exact date; recovery: apply buttons disable and offer "request a fresh read".
- **Treating a recommendation as a guarantee** - prevention: every headline carries a confidence band and a "what this does not guarantee" footer; recovery: the journal places the forecast beside the price at sale.
- **A price with no unit read as dollars** - prevention: every price carries its per-unit label and cents; recovery: the marketing dialog repeats the unit beside the quantity.
- **The stale state hidden behind a red dot** - prevention: the freshness chip says the word "stale" and the date, and apply buttons disable with "request a fresh read"; recovery: one click re-requests with the fee restated.

## Emotional experience and pacing

- **Before:** a small, real lump of uncertainty before a big sale - "should I hold?".
- **During:** focused comparison of cost, wait and confidence; the fee should feel like a real decision, not a button.
- **After:** quiet vindication, or an honest "the market moved" that teaches without shame.
- **Peak and ending:** the report landing in the inbox is the peak; the journal's advice-versus-sale line is the ending. Remove any feeling that the analyst lost the student money.

## Juice and feedback moments

- **Report delivered** (level 2): the inbox envelope opens into a one-page brief and the confidence band draws in; reduced motion: the brief appears with the band already drawn; sound: opt-in paper rustle.
- **Fee charged** (level 1): the ledger line slides into the cash strip with the exact $500; reduced motion: instant update with a highlight; sound: none.
- **Outcome review** (level 2): the journal draws the advice price and the sale price as two bars; reduced motion: the two numbers and their difference; sound: none.

## Open questions

- Is $500 the right fee to make the analyst worth considering but not automatic for a first-season student?
- Should the free sources show a confidence band too, or are "solid" and "hit or miss" enough?
- Which report line do students act on first - the headline, the basis note or the buyer-reputation note?

## Acceptance criteria

- [ ] A student can compare the paid analyst with the free sources on cost, wait and usefulness.
- [ ] The fee and the one-day lag are shown before the request and charged exactly once.
- [ ] The report is clearly a forecast with a confidence band, not a guarantee.
- [ ] A stale report cannot be applied, and the UI offers a fresh request.
- [ ] Advice that cannot change a settlement is labeled as information only.
- [ ] The marketing journal shows whether the advice beat the price at request time.
- [ ] Buyer reputation explains what it changes.
- [ ] Every irreversible action has a preview and a confirmation.
- [ ] No raw tool name, report id or JSON appears on the desk; lots and sources have human names.
- [ ] The request control states the fee and owner-hours in its own label, not in a tooltip.
- [ ] Every price shows cents and a per-unit label, and the confidence band is words plus a range.
- [ ] The report arrives with the fee line and the freshness date together, and a stale report cannot be applied.
- [ ] A 360 px render of the report reader has no horizontal overflow, and axe reports no serious or critical violations.

## Core dependencies (out of scope)

- The accuracy/bias draw and the actual quality of the generated forecast.
- Price spike, supply shock, basis and buyer-standing data in the market simulation.
- Settlement support for advanced instruments (HTA/options) where not yet modeled.
- The owner-hours accounting and the scheduler's Night delivery.
